# 发布边界

`publishCopy` 不会直接上到生产。

批准之后只创建一张待审工单，工单类型固定叫 `copy-review`。

工单里要带 trigger code、文案摘要、环境（test / staging / prod）。

`sendTestEmail` 的收件人只能是操作者本人，或名单里已有的地址。
