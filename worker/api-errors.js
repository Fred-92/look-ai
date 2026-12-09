// Return only our messages and known codes, never upstream messages or credentials.
export async function providerError(api){
 let code='';try{const e=(await api.json())?.error;code=String(e?.code||e?.type||'')}catch{}
 const errors={
  credit_balance_exhausted:['크레딧 잔액이 부족해요. OpenAI 결제 설정에서 잔액을 확인해주세요.','CREDITS_EXHAUSTED'],
  insufficient_quota:['API 사용 가능량이 부족해요. 결제·사용 한도를 확인해주세요.','QUOTA_EXCEEDED'],
  organization_spend_limit_exceeded:['조직의 API 지출 한도에 도달했어요. OpenAI 사용 한도를 확인해주세요.','SPEND_LIMIT'],
  project_spend_limit_exceeded:['프로젝트의 API 지출 한도에 도달했어요. OpenAI 사용 한도를 확인해주세요.','SPEND_LIMIT'],
  api_key_spend_limit_exceeded:['이 API 키의 지출 한도에 도달했어요. 키의 사용 한도를 확인해주세요.','SPEND_LIMIT'],
  organization_usage_limit_exceeded:['조직의 API 사용 한도에 도달했어요. OpenAI 사용 설정을 확인해주세요.','QUOTA_EXCEEDED'],
  model_not_found:['설정한 AI 모델을 사용할 수 없어요. 모델 이름과 사용 권한을 확인해주세요.','MODEL_UNAVAILABLE'],
  content_policy_violation:['이 사진이나 요청으로 착장을 만들지 못했어요. 다른 사진이나 요청을 사용해주세요.','CONTENT_REJECTED'],
 };
 const retry=Number(api.headers.get('retry-after')),seconds=Number.isFinite(retry)&&retry>0?Math.min(3600,Math.ceil(retry)):null;
 const fallback=api.status===429?['요청이 몰리고 있어요. '+(seconds?seconds+'초 뒤':'잠시 후')+' 다시 눌러주세요. 자동 재요청은 하지 않습니다.','RATE_LIMITED']:api.status===401?['API 키 인증에 실패했어요. 서버의 키 설정을 확인해주세요.','AUTH_FAILED']:api.status===403?['이 API 키의 모델 사용 권한을 확인해주세요.','PERMISSION_DENIED']:api.status===400?['사진이나 AI 모델 설정을 확인해주세요. 자동 재요청은 하지 않습니다.','INVALID_PROVIDER_REQUEST']:['AI 서버에 연결하지 못했어요. 잠시 후 다시 눌러주세요.','PROVIDER_UNAVAILABLE'];
 const [error,safeCode]=Object.hasOwn(errors,code)?errors[code]:fallback;
 return {error,code:safeCode,...(safeCode==='RATE_LIMITED'&&seconds?{retryAfter:seconds}:{}),status:api.status===429?429:502};
}
