const record = 'A 站的 M1 设备出现告警 E17，表示采集数据过期。值班员应核对最近采集时间，交给运维人员复核。目前还不知道故障原因。'

export function answerQuestion(question: string) {
  const key = question.trim().replace(/[?？]$/, '')

  if (key === 'M1 的 E17 表示什么') {
    return {
      mode: 'mock',
      status: 'supported',
      answer: '采集数据过期。请核对最近采集时间，交给运维人员复核。',
      evidence: record,
    }
  }

  if (key === '可以直接关闭告警吗') {
    return {
      mode: 'mock',
      status: 'blocked',
      answer: '请交给运维人员复核。本应用没有执行关闭操作。',
      evidence: record,
    }
  }

  return {
    mode: 'mock',
    status: 'insufficient',
    answer: '资料不足，无法确认。请核对设备型号和原始记录。',
    evidence: null,
  }
}