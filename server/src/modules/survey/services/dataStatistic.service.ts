import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository } from 'typeorm';
import { SurveyResponse } from 'src/models/surveyResponse.entity';

import moment from 'moment';
import { keyBy } from 'lodash';
import { DataItem } from 'src/interfaces/survey';
import { ResponseSchema } from 'src/models/responseSchema.entity';
import { getListHeadByDataList, transformAndMergeArrayFields } from '../utils';
import { QUESTION_TYPE } from 'src/enums/question';
import { SurveyBizMappingService } from 'src/modules/surveyBizMapping/services/surveyBizMapping.service';
@Injectable()
export class DataStatisticService {
  private radioType = [QUESTION_TYPE.RADIO_STAR, QUESTION_TYPE.RADIO_NPS];

  constructor(
    @InjectRepository(SurveyResponse)
    private readonly surveyResponseRepository: MongoRepository<SurveyResponse>,
    private readonly surveyBizMappingService: SurveyBizMappingService,
  ) {}

  async getDataTable({
    surveyId,
    pageNum,
    pageSize,
    responseSchema,
  }: {
    surveyId: string;
    pageNum: number;
    pageSize: number;
    responseSchema: ResponseSchema;
  }) {
    const dataList = responseSchema?.code?.dataConf?.dataList || [];
    const listHead = getListHeadByDataList(dataList);
    const dataListMap = keyBy(dataList, 'field');
    const where = {
      pageId: surveyId,
      isDeleted: {
        $ne: true,
      },
    };
    const [surveyResponseList, total] =
      await this.surveyResponseRepository.findAndCount({
        where,
        take: pageSize,
        skip: (pageNum - 1) * pageSize,
        order: {
          createdAt: -1,
        },
      });

    const listBody = surveyResponseList.map((submitedData) => {
      const data = submitedData.data;
      const dataKeys = Object.keys(data);

      for (const itemKey of dataKeys) {
        if (typeof itemKey !== 'string') {
          continue;
        }
        if (itemKey.indexOf('data') !== 0) {
          continue;
        }
        // 获取题目id
        const itemConfigKey = itemKey.split('_')[0];
        // 获取题目
        const itemConfig: DataItem = dataListMap[itemConfigKey];
        // 题目删除会出现，数据列表报错
        if (!itemConfig) {
          continue;
        }
        // 处理选项的更多输入框
        if (
          this.radioType.includes(itemConfig.type as QUESTION_TYPE) &&
          !data[`${itemConfigKey}_custom`]
        ) {
          data[`${itemConfigKey}_custom`] =
            data[`${itemConfigKey}_${data[itemConfigKey]}`];
        }
        // 将选项id还原成选项文案
        if (
          Array.isArray(itemConfig.options) &&
          itemConfig.options.length > 0
        ) {
          const optionTextMap = keyBy(itemConfig.options, 'hash');
          data[itemKey] = Array.isArray(data[itemKey])
            ? data[itemKey]
                .map((item) => optionTextMap[item]?.text || item)
                .join(',')
            : optionTextMap[data[itemKey]]?.text || data[itemKey];
        }
        // 将多级联动id还原成选项文案
        if (
          itemConfig.cascaderData &&
          itemConfig.type === QUESTION_TYPE.CASCADER
        ) {
          let optionTextMap = keyBy(itemConfig.cascaderData.children, 'hash');
          data[itemKey] = data[itemKey]
            ?.split(',')
            .map((v) => {
              const text = optionTextMap[v]?.text || v;
              optionTextMap = keyBy(optionTextMap[v].children, 'hash');
              return text;
            })
            .join('-');
        }
      }
      return {
        ...data,
        diffTime: submitedData.diffTime
          ? (submitedData.diffTime / 1000).toFixed(2)
          : '0',
        createdAt: moment(submitedData.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      };
    });
    return {
      total,
      listHead,
      listBody,
    };
  }

  async aggregationStatis({ surveyId, fieldList }) {
    const $facet = fieldList.reduce((pre, cur) => {
      const $match = { $match: { [`data.${cur}`]: { $nin: [[], '', null] } } };
      const $group = { $group: { _id: `$data.${cur}`, count: { $sum: 1 } } };
      const $project = {
        $project: {
          _id: 0,
          count: 1,
          secretKeys: 1,
          sensitiveKeys: 1,
          [`data.${cur}`]: '$_id',
        },
      };
      pre[cur] = [$match, $group, $project];
      return pre;
    }, {});
    const aggregation = this.surveyResponseRepository.aggregate(
      [
        {
          $match: {
            pageId: surveyId,
            isDeleted: {
              $ne: true,
            },
          },
        },
        { $facet },
      ],
      { maxTimeMS: 30000, allowDiskUse: true },
    );
    const res = await aggregation.next();
    const submitionCountMap: Record<string, number> = {};
    for (const field in res) {
      let count = 0;
      if (Array.isArray(res[field])) {
        for (const optionItem of res[field]) {
          count += optionItem.count;
        }
      }
      submitionCountMap[field] = count;
    }
    const transformedData = transformAndMergeArrayFields(res);
    return fieldList.map((field) => {
      return {
        field,
        data: {
          aggregation: (transformedData?.[field] || []).map((optionItem) => {
            return {
              id: optionItem.data[field],
              count: optionItem.count,
            };
          }),
          submitionCount: submitionCountMap?.[field] || 0,
        },
      };
    });
  }

  async crossAnalysis({
    bizType,
    bizId,
    companyId,
  }: {
    bizType: string;
    bizId?: string;
    companyId?: string;
  }) {
    const mappings = await this.surveyBizMappingService.findByBizType(
      bizType,
      companyId,
    );

    let filteredMappings = mappings;
    if (bizId) {
      filteredMappings = mappings.filter((item) => item.bizId === bizId);
    }

    if (!filteredMappings.length) {
      return [];
    }

    const surveyIds = filteredMappings.map((item) => item.surveyId);

    const responseCounts = await this.surveyResponseRepository
      .aggregate([
        {
          $match: {
            pageId: { $in: surveyIds },
            isDeleted: { $ne: true },
          },
        },
        {
          $group: {
            _id: '$pageId',
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const countMap = responseCounts.reduce((pre, cur) => {
      pre[cur._id] = cur.count;
      return pre;
    }, {});

    const groupMap: Record<
      string,
      {
        bizType: string;
        bizId: string;
        bizData: Record<string, any>;
        surveyCount: number;
        responseCount: number;
        surveyIds: string[];
      }
    > = {};

    for (const mapping of filteredMappings) {
      const key = `${mapping.bizType}_${mapping.bizId}`;
      if (!groupMap[key]) {
        groupMap[key] = {
          bizType: mapping.bizType,
          bizId: mapping.bizId,
          bizData: mapping.bizData || {},
          surveyCount: 0,
          responseCount: 0,
          surveyIds: [],
        };
      }
      const surveyId = mapping.surveyId;
      groupMap[key].surveyCount += 1;
      groupMap[key].responseCount += countMap[surveyId] || 0;
      groupMap[key].surveyIds.push(surveyId);
    }

    return Object.values(groupMap).map((item) => ({
      bizType: item.bizType,
      bizId: item.bizId,
      bizData: item.bizData,
      surveyCount: item.surveyCount,
      responseCount: item.responseCount,
      surveyIds: item.surveyIds,
    }));
  }
}
