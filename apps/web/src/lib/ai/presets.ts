// 已实测这些接口允许浏览器跨域调用(CORS)。模型名会变,设置页可"获取模型列表"。
export interface Preset {
  id: string
  label: string
  baseUrl: string
  model: string
  keyUrl?: string
  note?: string
}

export const PRESETS: Preset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    keyUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'qwen',
    label: '通义千问(阿里云百炼)',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
    keyUrl: 'https://bailian.console.aliyun.com/',
  },
  {
    id: 'siliconflow',
    label: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen3-8B',
    keyUrl: 'https://cloud.siliconflow.cn/account/ak',
    note: '有免费的小模型,适合先试用。',
  },
  {
    id: 'kimi',
    label: 'Kimi(月之暗面)',
    baseUrl: 'https://api.moonshot.cn/v1',
    model: 'kimi-k2.6',
    keyUrl: 'https://platform.moonshot.cn/console/api-keys',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: '',
    keyUrl: 'https://platform.openai.com/api-keys',
    note: '填好 Key 后点「获取模型列表」选一个模型。',
  },
  {
    id: 'ollama',
    label: 'Ollama(本机)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen3:8b',
    note: '不需要 Key。启动 Ollama 前要设置 OLLAMA_ORIGINS 为本站地址;第一次连接时浏览器会询问是否允许访问本机设备,选「允许」。',
  },
  { id: 'custom', label: '自定义(OpenAI 兼容接口)', baseUrl: '', model: '' },
]

export const PRESET_BY_ID = Object.fromEntries(PRESETS.map((p) => [p.id, p])) as Record<string, Preset>
