import React, { useState, useEffect } from 'react';
import { 
  Editor,
  EditorState,
  RichUtils,
  ContentState,
} from 'draft-js';
import { tagFormatArr, insertText, replaceAllPlaceholders } from '@/common';
import { CustomStyleMap } from '@/types/modalType';

function RichTextItem(props: {
  customStyleMap: CustomStyleMap;
  tagText: string;
  flag?: string;
}) {
  const { customStyleMap, tagText, flag } = props;
  const [myEditorState, setMyEditorState] = useState(EditorState.createEmpty());

  useEffect(() => {
    if(tagText) {
      const arr = tagFormatArr(tagText);
      const emptyContentState = ContentState.createFromText('');
      let newEditorState = EditorState.createWithContent(emptyContentState);

      // console.log('-----richtextItem.arr:', arr, customStyleMap);
      if(arr.length === 0) {
        newEditorState = insertText(newEditorState, tagText, '');
      } else {
        arr.forEach(item => {
          newEditorState = insertText(newEditorState, !item.label && item.newLine ? '\n' : item.label, item.style);
          const currentStyle = newEditorState.getCurrentInlineStyle();

          currentStyle.forEach((currentStyle: any) => {
            newEditorState = RichUtils.toggleInlineStyle(newEditorState, currentStyle); // 取消当前样式
          });
        });
      }
      
      // setMyEditorState(newEditorState);
      setMyEditorState(replaceAllPlaceholders(newEditorState));
    }
  }, [customStyleMap, tagText])
  return (
    <div style={flag ? {...customStyleMap[flag]} : {}}>
      <Editor
        customStyleMap={customStyleMap}
        editorState={myEditorState}
        onChange={() => false}
        readOnly={true}
      />
    </div>
    
  )
}

export default React.memo(RichTextItem);