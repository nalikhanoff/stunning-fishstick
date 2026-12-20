# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `amountMinor` is `Int` and `amount` is calculated from `amountMinor`.

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: `INT GENERATED ALWAYS AS IDENTITY` ids.

Так проще. В реальном мире скорее всего выбрал бы uuid v7, так как он в страницах заполняется равномерно и не раздувает размер индекса

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Баланс скорее всего буду вычитывать из транзакции, как и available.

Balance = all incoming in COMPLETED status - all outgoing in COMPLETED status.

Available = all incoming in COMPLETED status - all outgoing in COMPLETED - outgoing HELD withоut child transactions.

Я в начале удалил parent_id колонку, но потом вернул, так как они связаны уже с другими логиками как refund или chargeback и мне не стоило эту колонку трогать.

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->


## Monthly stats

Так, тайм зона будет utc, для разных валют просчитаю для разных валют и укажу валюту.

Chosen: _not decided yet_

<!-- OWNER: how months are cut (time zone), what counts as income and
expense (own-account transfers, refunds, chargebacks), and what you do about
accounts in different currencies -->


## Mutations and concurrency

Chosen: _not decided yet_

Буду использовать pessimistic lock и запрашивать уникальный ключ идемпотентности на каждый запрос.

В transfer при блокировке отсортировал по id, так как есть вероятность дедлока.

В запросе Query.user данные получил внутри транзакции с уровнем изоляции Repeatable Read, потому что Призма связанные вложения (accounts, outgoing, incoming) получает отдельными запросами, а Repeatable Read дает только один снимок данных во время транзакции и данные будут согласованными.

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: _not decided yet_

Буду делать один большой запрос с инклюдами аккаунта и транзакции и в коде буду высчитывать. Так проще и в требованиях не сказано что нужно оптимизировать, но в реальном мире лучше в базе посчитать available, balance и monthly stats одним или несколькими параллельными запросами и отдавать их чем тянуть все данные как я буду делать сейчас

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: _not decided yet_

Скорее всего с отдельного контейнера буду запускать миграцию, он стартанет до старта аппы и остановится после того как миграции закончились

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->


## Dockerfile

Chosen: _not decided yet_

<!-- OWNER: what ends up in the final image and why; its size and start
time -->


## Template conventions

Chosen: _not decided yet_

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->


## What I delegated

Chosen: _not decided yet_

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->
