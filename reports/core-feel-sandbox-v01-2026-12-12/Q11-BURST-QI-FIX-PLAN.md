# Q11爆发不返还犟气最小方案
推荐A：tryTopHit已有burst参数，burst=true时跳过topContact收益结算但保留木箱位移与接触登记分离——需注意ContactSettler边沿：爆发登记接触后普通顶可能无法结算，方案为burst时不登记收益边沿、只做位移，离开后clearSeparatedContacts正常清理。
比较：A改1文件1函数影响最小；B分离结算改动大；C拦截层多余。A′/B都走tryTopHit(burst=true)一致。
数值：爆发各场景最终气0返还0；普通顶8递减不变；位移1.5/4不变；冷却650不变。
反向：误伤普通顶（验证Q8）、位移丢失（验C2）、边沿残留（爆发后离开再顶验收益）。
未改源码。
