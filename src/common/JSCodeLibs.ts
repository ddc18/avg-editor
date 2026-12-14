const LibCodeEnd = `}\n`;

const LibCodeStart = `

Widget = {
    AlignMode: {
        ONCE: 0,
        ALWAYS: 1,
        ON_WINDOW_RESIZE: 2
    }
};



VerticalTextAlignment = {
    TOP: 0,
    CENTER: 1,
    BOTTOM: 2
};

ActionEffectType = {
    none: 0,
    opacity: 1
};

UILayerIdx = {
    layer_0: 0,
    layer_1: 1,
    layer_2: 2,
    layer_3: 3,
    layer_4: 4,
    layer_5: 5,
    layer_6: 6,
    layer_7: 7,
    layer_8: 8
};





UIComType = {
    Layer: 1,
    View: 1,
    Label: 1,
    Image: 1,
    Button: 1,
    EditBox: 1,
    RichText: 1,
    Toggle: 1,
    ProgressBar: 1,
    VideoPlayer: 1,
    Slider: 1,
    PSlider: 1,
    ScrollBar: 1,
    ScrollView: 1,
    RecordInfo: 1
};

Sprite = {
    Type: {
        SIMPLE: 0,
        SLICED: 1,
        TILED: 2,
        FILLED: 3
    },
    SizeMode: {
        CUSTOM: 0,
        TRIMMED: 1,
        RAW: 2
    }
};

Overflow = {
    NONE: 0,
    CLAMP: 1,
    SHRINK: 2,
    RESIZE_HEIGHT: 3
}


MEEase = {
    linearNone: null,
    linearIn: null,
    linearInOut: null,
    linearOut: null,
    bounceIn: null,
    bounceInOut: null,
    bounceOut: null,
    backIn: null,
    backInOut: null,
    backOut: null,
    elasticIn: null,
    elasticInOut: null,
    elasticOut: null,
    strongIn: null,
    strongInOut: null,
    strongOut: null,
    sineInOut: null,
    sineIn: null,
    sineOut: null,
    quintIn: null,
    quintInOut: null,
    quintOut: null,
    quartIn: null,
    quartInOut: null,
    quartOut: null,
    cubicIn: null,
    cubicInOut: null,
    cubicOut: null,
    quadIn: null,
    quadInOut: null,
    quadOut: null,
    expoIn: null,
    expoInOut: null,
    expoOut: null,
    circIn: null,
    circInOut: null,
    circOut: null,
}

Layers = {
    Enum: {
        NONE: 1,
        IGNORE_RAYCAST: 1,
        GIZMOS: 1,
        EDITOR: 1,
        UI_3D: 1,
        SCENE_GIZMO: 1,
        UI_2D: 1,
        PROFILER: 1,
        DEFAULT: 1,
        ALL: 1
    }
};


HorizontalTextAlignment = {
    LEFT: 0,
    CENTER: 1,
    RIGHT: 2
}

WindowType = {
    FullWindow: 0,
    SysDialogWindow: 1
}

EditBox = {
    InputFlag: {
        PASSWORD: 0,
        SENSITIVE: 1,
        INITIAL_CAPS_WORD: 2,
        INITIAL_CAPS_SENTENCE: 3,
        INITIAL_CAPS_ALL_CHARACTERS: 4,
        DEFAULT: 5
    },
    InputMode: {
        ANY: 0,
        EMAIL_ADDR: 1,
        NUMERIC: 2,
        PHONE_NUMBER: 3,
        URL: 4,
        DECIMAL: 5,
        SINGLE_LINE: 6
    },
    KeyboardReturnType: {
        DEFAULT: 0,
        DONE: 1,
        SEND: 2,
        SEARCH: 3,
        GO: 4,
        NEXT: 5
    }
}

ProgressBar = {
    Mode: {
        HORIZONTAL: 0,
        VERTICAL: 1,
        FILLED: 2
    }
}

VideoPlayer = {
    ResourceType: {
        REMOTE: 0,
        LOCAL: 0
    }
}

Slider = {
    Direction: {
        Horizontal: 0,
        Vertical: 1
    }
}

ScrollBar = {
    Direction: {
        HORIZONTAL: 0,
        VERTICAL: 1
    }
}

ActionFilterType = {
    GaussionBlur: 0,
    Lightness: 1,
    Gray: 2
}




class win  {

var_sample={};
var_forever={};
var_sys={};
array_sample={}
array_forever={}


ui_showWindow(type, name, layer) {

}

ui_closeWindow(name) {

}

ui_showWind(name) {

}



tag(f_id, tag_id) {

}





ui_createCom(data) {

}

ui_createOptionGroup(data){

}

ui_createPercentage(data){

}

ui_createExitButton(data){

}

ui_createBuyButton(data){
    
}

ui_createTextDisplay(data){
    
}

ui_createEditBoxGroup(data){

}

restart(){

}

ui_showMenu(data) {

}

ui_hideMenu() {
}

ui_callUI(data) {

}

createUI(data) {

}


ui_repalceUI(data) {

}

ui_removeCurrentUI() {

}

sysdialog_On(data, effectType) {

}

getHistoryStory(commplete) {

}

sysdialog_Off(data) {

}

sysdialog_setAuto(auto){

}

createStyle(data) {
    
}

getStyle(name) {
   
}

math_getTime() {
   
}

getServerTime(data){

}

math_getPos(target_name) {
   
}

video_play(target_name, res_id, loop , volume, cbs) {
   
}

video_stop(target_name) {
   
}

video_resume(target_name) {
   
}

video_pause(target_name) {
  
}

video_getCurrentTime(target_name) {
   
}

video_getDuration(target_name) {
  
}

video_getIsPlaying(target_name) {
   
}

audio_playBGM(data) {
  
}

audio_stopBGM() {
  
}

audio_playBGM_volume(volume){

}

audio_playAudio(data) {
  
}

act_upAttr(data) {
    
}

act_show(data) {
   
}

act_hide(data) {
    
}

act_remove(data) {
   
}

act_moveTo(data) {
    
}

act_rotateTo(data) {
    
}

act_opacityTo(data) {
    
}


act_scaleTo(data) {
   
}

act_changeMaskTo(data) {
   
}

act_changeIndex(data) {
 
}

act_flip(data) {
   
}

act_filter(data) {
    
}

act_printer(data) {
    
}

act_delay(data) {
   
}

act_Flicker(data, res_id) {
  
}

create_Flicker(data, window_name, res_id) {

}

act_shakeScreen(data) {
   
}

shakeCamera(strength, speed, angle, duration, loop) {

}

stop_shakeScreen(){

}

random(data){

}

addMouseListener(data){

}

addEventListener(key, callBack) {
   
}

removeListener(key, callBack) {
    
}

triggerEvent(key, data) {
    
}

as_jump(data ) {
   
}

 create_drama(to_resId, effectType, name, duration ) {
   
}

as_display(data ) {

  

}

data_getArchives(callBack){

}

data_setArchives(data,callBack){

}

data_screenshotNode(canvasSc){

}

data_getGameSetting(){

}

data_setGameSetting(data){

}

createLock(data){

}

};



async function runInSequence() {
       
`;

export {
    LibCodeEnd,
    LibCodeStart
}