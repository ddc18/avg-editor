'use client'

import { createContext } from 'react';
import languageData from '../language/index';

const isBrowser = () => typeof window !== 'undefined';
const language = isBrowser() && window.localStorage.getItem('language') || 'zh';
const languageText = languageData[language];
const LanguageContext = createContext(languageData[language] || languageData.zh);

export {
  isBrowser,
  LanguageContext,
  languageText
}