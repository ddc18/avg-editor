import style from '../../page.module.scss';
import { Flex, Popover } from 'antd';
import { InfoCircleFilled } from '@ant-design/icons';
import React, { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { formatNumberToW, getURLParams } from '@/common/index';
import { CodeInfoProps } from '@/types/modalType';
import { request } from '@/common/request/index';

const gameId = getURLParams().game_id;

const CodeInfo = (props: CodeInfoProps) => {
  const { children, plotKey, currentPlotTotal, codeLen } = props;
  const text = useContext(LanguageContext);
  const [total, setTotal] = useState(0);

  const init = async () => {
    try {
      const res = await request({
        url: `/story/words`,
        method: 'get',
        params: { gameId },
        timeout: 10000,
        disableRetry: true,
        noMessage: true
      })

      if(res.data) {
        let thatTotal = 0;

        for(let item in res.data) {
          if(item !== plotKey) {
            thatTotal += res.data[item];
          } 
        }
        setTotal(thatTotal);
        // console.warn('总剧情字数', thatTotal)
      }
    } catch (error) {
      // message.error(text.message3)
      console.warn('----error', JSON.stringify(error))
      return false;
    }
  }
  useEffect(() => {
    init()
  }, []);

  return (
    <Flex className={style.subInfo}>
      <div className={style.left}>
        {children}
      </div>
      <div className={style.right}>
        <Popover placement="top" content={text.popupText301}>
          <InfoCircleFilled style={{fontSize: 15}} />&nbsp;&nbsp;
        </Popover>
        {text.popupText298}：{formatNumberToW(currentPlotTotal)}&nbsp;&nbsp;
        {text.popupText299}：{formatNumberToW(total + currentPlotTotal)}&nbsp;&nbsp;
        {codeLen ? `${text.popupText300}：${formatNumberToW(codeLen)}` : ''}
      </div>
    </Flex>
  )
}

export default React.memo(CodeInfo);