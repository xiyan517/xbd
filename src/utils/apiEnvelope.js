/**
 * axios 响应拦截已返回整包 body：{ code, data, msg }
 * data 可能是 JSON 字符串或已解析的对象/数组，统一取出并尽量解析。
 */
export function unwrapApiPayload(res) {
  if (res == null) return null;
  const inner = res.data !== undefined ? res.data : res;
  return parseMaybeJsonString(inner);
}

export function parseMaybeJsonString(val) {
  if (val == null) return null;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

/** 仍包一层 { code, data } 时多剥一层（部分接口会套两层） */
export function unwrapNestedEnvelope(val) {
  if (val == null) return null;
  if (typeof val === 'object' && !Array.isArray(val) && val.data !== undefined) {
    if (val.code !== undefined || val.Code !== undefined) {
      return parseMaybeJsonString(val.data);
    }
  }
  return val;
}
