// 只在浏览器端启动的 worker（生产构建也保留，这样线上演示也能跑 mock）
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)
