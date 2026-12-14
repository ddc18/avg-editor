import style from './page.module.scss';
import { Modal, Table, Input, message, Flex, Button } from 'antd';
import { useContext, useState, useEffect, useMemo } from 'react';
import { LanguageContext } from '../../../../context/languageContext';
import type { I18nProps, I18nData } from '@/types/i18n';
import { checkVarNameAble, createUuid, insertUniqueName, getCookie } from '@/common';
import * as XLSX from 'xlsx';
import { getI18nListApi, setI18nListApi } from '@/app/api/i18n';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import { updateI18n } from '@/lib/features/i18n/indexSlice';
import { RootState } from '@/lib/store';
import { eventBus } from '@/common/stompService';
import { topic } from '@/common/variable';

export default function I18n(props: I18nProps) {
  const { open, onCancel, onOk } = props;
  const text = useContext(LanguageContext);
  const [idInputError, setIdInputError] = useState<string>('');
  const [confirmLoading, setConfirmLoading] = useState<boolean>(false);
  const dispatch = useAppDispatch();
  const i18nDataList = useAppSelector((state: RootState) => state.i18n.i18n);
  const [dataSource, setDataSource] = useState<I18nData[]>([]);
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // 通用工具函数
  const validateId = (id: string, key: string): boolean => {
    if (!checkVarNameAble(id)) {
      setIdInputError(key);
      message.error(text.message17);
      return false;
    }
    return true;
  };

  const checkDuplicateIds = (): boolean => {
    const idArr = dataSource.map(item => item.id);
    const hasDuplicate = idArr.some((item: string) => 
      idArr.filter(i => i === item).length > 1
    );
    
    if (hasDuplicate) {
      message.error(`id${text.repeat}`);
      return false;
    }
    return true;
  };

  // 行操作函数
  const addRow = () => {
    const idArr = dataSource.map(item => item.id);
    const newId = insertUniqueName(idArr, 'text');
    setDataSource(prev => [...prev, {
      key: createUuid(),
      id: newId,
      'zh-CN': '',
      'zh-TW': '',
      'en-US': '',
      'ja-JP': '',
      'ko-KR': '',
    }]);
  }

  const idChange = (value: string, key: string) => {
    setIdInputError('');
    setDataSource(prev => 
      prev.map(item => item.key === key ? {...item, id: value} : item)
    );
  }

  const idBlur = (value: string, key: string) => {
    validateId(value, key);
    checkDuplicateIds();
  }

  const textChange = (value: string, flag: string, key: string) => {
    setDataSource(prev => 
      prev.map(item => item.key === key ? {...item, [flag]: value} : item)
    );
  }

  const deleteRow = (key: string) => {
    setDataSource(prev => prev.filter(item => item.key !== key));
  }

  // Excel操作函数
  const createExcelData = () => {
    const headers = ['id', text.language2, text.language6, text.language3, text.language4, text.language5];
    const rows = dataSource.map(item => 
      [item.id, item['zh-CN'], item['zh-TW'], item['en-US'], item['ja-JP'], item['ko-KR']]
    );
    
    return [headers, ...rows];
  };

  const exportExcel = () => {
    const wsData = createExcelData();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, text.popupText377);
    XLSX.writeFile(wb, 'i18n.xlsx');
  }

  const downloadTemplate = () => {
    const wsData = [
      ['id', text.language2, text.language6, text.language3, text.language4, text.language5],
      ['text1', text.popupText378, text.popupText379, text.popupText380, text.popupText381, text.popupText382]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, text.popupText377);
    XLSX.writeFile(wb, 'i18n.xlsx');
  }

  const processExcelFile = (file: File) => {
    const fileReader = new FileReader();
    
    fileReader.onload = (event: ProgressEvent<FileReader>) => {
      try {
        if (event?.target?.result) {
          const workbook = XLSX.read(event.target.result, { type: 'buffer' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          
          if (sheet) {
            const jsonData = XLSX.utils.sheet_to_json(sheet);
            setDataSource(jsonData.map((item: any) => ({
              key: createUuid(),
              id: item.id,
              'zh-CN': item['zh-CN'] || '',
              'zh-TW': item['zh-TW'] || '',
              'en-US': item['en-US'] || '',
              'ja-JP': item['ja-JP'] || '',
              'ko-KR': item['ko-KR'] || '',
            })));
          }
        }
      } catch (e) {
        message.error(text.popupText386);
      }
    };
    
    fileReader.readAsArrayBuffer(file);
  }

  const importExcel = () => {
    Modal.confirm({
      title: text.tip,
      content: text.popupText388,
      centered: true,
      okText: text.confirm,
      cancelText: text.cancel,
      onOk: () => {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.xlsx, .xls';
        
        fileInput.onchange = (e: any) => {
          const file = e.target.files[0];
          if (file) {
            processExcelFile(file);
          } else {
            message.error(text.popupText386);
          }
        };
        
        fileInput.click();
      }
    });
  }

  // 过滤后的数据源
  const filteredDataSource = useMemo(() => dataSource.filter(item => 
    item['zh-CN'].includes(searchKeyword) ||
    item['zh-TW'].includes(searchKeyword) ||
    item['en-US'].includes(searchKeyword) ||
    item['ja-JP'].includes(searchKeyword) ||
    item['ko-KR'].includes(searchKeyword)
  ), [dataSource, searchKeyword]);

  // 提交操作
  const onMyOk = async () => {
    // 验证所有ID是否符合要求
    for (const item of dataSource) {
      if (!validateId(item.id, item.key)) {
        return;
      }
    }
    
    // 验证ID是否有重复
    if (!checkDuplicateIds()) return;
    setConfirmLoading(true);
    try {
      // 只有数据变化时才提交
      if (JSON.stringify(dataSource) !== JSON.stringify(i18nDataList)) {
        await setI18nListApi(JSON.stringify(dataSource));
        dispatch(updateI18n(dataSource));
      }
      onOk();
    } finally {
      setConfirmLoading(false);
    }
  };

  // 初始化和数据监听
  useEffect(() => {
    getI18nListApi().then((res: any) => {
      try {
        if (res.data !== '') {
          const data = JSON.parse(res.data);
          dispatch(updateI18n(data));
        }
      } catch (error) {
        message.error(text.popupText390);
      }
    });

    // 广播多人协作
    const userId = getCookie('u_id');
    const handleMessage = (data: any) => {
      if (data.userId === userId) return;
      if (data.topic === 'i18n' && data.data !== '') {
        dispatch(updateI18n(JSON.parse(data.data)));
      }
    };

    eventBus.on(topic, handleMessage);

    return () => {
      eventBus.off(topic, handleMessage);
    };
  }, [dispatch, text]);

  useEffect(() => {
    setDataSource(i18nDataList);
  }, [i18nDataList]);

  // 表格配置
  const columns = [
    {
      title: 'id',
      dataIndex: 'id',
      key: 'id',
      width: 150,
      render: (id: string, record: any) => (
        <Input 
          status={!id || idInputError === record.key ? 'error' : ''} 
          value={id} 
          onChange={(e) => idChange(e.target.value, record.key)} 
          onBlur={(e) => idBlur(e.target.value, record.key)} 
          maxLength={200} 
        />
      )
    },
    {
      title: text.language2,
      dataIndex: 'zh-CN',
      key: 'zh-CN',
      render: (_: string, record: any) => (
        <Input 
          value={record['zh-CN']} 
          onChange={(e) => textChange(e.target.value, 'zh-CN', record.key)} 
          placeholder={text.popupText378} 
        />
      )
    },
    {
      title: text.language6,
      dataIndex: 'zh-TW',
      key: 'zh-TW',
      render: (_: string, record: any) => (
        <Input 
          value={record['zh-TW']} 
          onChange={(e) => textChange(e.target.value, 'zh-TW', record.key)} 
          placeholder={text.popupText379} 
        />
      )
    },
    {
      title: text.language3,
      dataIndex: 'en-US',
      key: 'en-US',
      render: (_: string, record: any) => (
        <Input 
          value={record['en-US']} 
          onChange={(e) => textChange(e.target.value, 'en-US', record.key)} 
          placeholder={text.popupText380} 
        />
      )
    },
    {
      title: text.language4,
      dataIndex: 'ko-KR',
      key: 'ko-KR',
      render: (_: string, record: any) => (
        <Input 
          value={record['ko-KR']} 
          onChange={(e) => textChange(e.target.value, 'ko-KR', record.key)} 
          placeholder={text.popupText382} 
        />
      )
    },
    {
      title: text.language5,
      dataIndex: 'ja-JP',
      key: 'ja-JP',
      render: (_: string, record: any) => (
        <Input 
          value={record['ja-JP']} 
          onChange={(e) => textChange(e.target.value, 'ja-JP', record.key)} 
          placeholder={text.popupText381} 
        />
      )
    },
    {
      title: text.dataBtn14,
      dataIndex: 'handle',
      key: 'handle',
      width: 80,
      render: (_: string, record: any) => (
        <Button type='link' onClick={() => deleteRow(record.key)}>
          {text.delete}
        </Button>
      )
    }
  ];

  return (
    <Modal
      title={text.popupText377}
      open={open}
      onCancel={onCancel}
      centered={true}
      footer={null}
      width={1280}
      className={style.i18nModal}
    >
      <Flex>
        <Button onClick={addRow} type='primary'>
          {text.popupText389}
        </Button>
        <Input 
          placeholder={text.popupText394}
          value={searchKeyword} 
          onChange={(e) => setSearchKeyword(e.target.value)} 
          style={{ margin: '0 0 16px 16px', width: 500 }}
        />
      </Flex>
      <Table 
        size='small'
        columns={columns} 
        dataSource={filteredDataSource} 
        pagination={false} 
        scroll={{ y: 550 }}
        style={{ height: 600 }}
      />
      
      <Flex className={style.modalFooter}>
        <Flex className={style.left}>
          <Button onClick={exportExcel} className={style.btn}>
            {text.popupText383}
          </Button>
          <Button type='primary' onClick={importExcel} className={style.btn}>
            {text.popupText384}
          </Button>
          <Button type='link' onClick={downloadTemplate} className={style.btn}>
            {text.popupText387}
          </Button>
        </Flex>
        
        <Flex className={style.right} justify='end'>
          <Button onClick={onCancel} className={style.btn}>
            {text.cancel}
          </Button>
          <Button type='primary' loading={confirmLoading} onClick={onMyOk} className={style.btn}>
            {text.confirm}
          </Button>
        </Flex>
      </Flex>
    </Modal>
  );
}