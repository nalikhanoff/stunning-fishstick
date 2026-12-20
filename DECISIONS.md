# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `amountMinor` is `Int` and `amount` is calculated from `amountMinor`.

Float я убрал и заменил на Int, так как в float нельзя хранить деньги (0.1 + 02 = 0.3000...4).
Перед возвратом делаю преобразование через деление на сто, так как в требованиях задачи явно спрашивается не центы а доллары.
Не использовал Decimal, потому что в интах меньше преобразовании и так проще


## Primary keys and seed data

Chosen: `INT GENERATED ALWAYS AS IDENTITY` ids.

я выбрал GENERATED ALWAYS AS IDENTITY так как он современное решение и стандартный SQL. Я отдельно сдвинул последовательность через setval, так как был конфликт при первой вставке. В реальном мире скорее всего выбрал бы uuid v7 а не uuid v4, так как он в страницах заполняется упорядоченно и не раздувает размер индекса 


## Balance and available

Баланс скорее всего буду вычитывать из транзакции, как и available.

Balance = all incoming in COMPLETED status - all outgoing in COMPLETED status.

Available = all incoming in COMPLETED status - all outgoing in COMPLETED - outgoing HELD withоut child transactions.

Я в начале удалил parent_id колонку, но потом вернул, так как они связаны уже с другими логиками как refund или chargeback и мне не стоило эту колонку трогать.

## Monthly stats

Тайм зона в utc, просчитаю для каждой валюты отдельно и укажу валюту, в статистике счета одной валюты складываются.

Доход: все входящие транзакции (incoming) со статусом COMPLETED.
Расход: все исходящие транзакции (outgoing) со статусом COMPLETED.

Не учитываю HELD и FAILED.

count это число входящих и исходящих транзакции.

Переводы между своими счетами попадают и в расход и в доход месяца.

## Mutations and concurrency

Использовал pessimistic lock и запрашиваю уникальный ключ идемпотентности на каждый запрос.

В transfer при блокировке отсортировал по id, так как есть вероятность дедлока.

В запросе Query.user данные получил внутри транзакции с уровнем изоляции Repeatable Read, потому что Призма связанные вложения (accounts, outgoing, incoming) получает отдельными запросами, а Repeatable Read дает только один снимок данных во время транзакции и данные будут согласованными.

## Nested data in GraphQL

Буду делать один большой запрос с инклюдами аккаунта и транзакции и в коде буду высчитывать. Так проще и в требованиях не сказано что нужно оптимизировать, но в реальном мире лучше в базе посчитать available, balance и monthly stats одним или несколькими параллельными запросами и отдавать их чем тянуть все данные как я буду делать сейчас


## Database initialization

С отдельного контейнера буду запускать миграцию, он стартанет до старта аппы и остановится после того как миграции закончатся.

Миграция не запустится если БД не готов.

Если миграция упадет, то аппа не запустится.

А аппа запустится после миграции с двумя репликами.


## Dockerfile

Для запуска миграции образ из стадии билд с дев зависимостями. В образ аппы не войдет дев зависимости плюс указанные в файле .dockerignore. 


## Template conventions

Chosen: _not decided yet_

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->
