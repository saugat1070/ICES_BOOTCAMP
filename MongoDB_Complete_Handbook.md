# MongoDB: From Fundamentals to Production Engineering

**A practical textbook for MongoDB, Node.js, TypeScript, and Mongoose**  
**Edition:** November 2026  
**Audience:** Backend developers who want to understand both the database and the application layer

> **Scope and version note:** Examples use broadly supported modern MongoDB syntax, `mongosh`, and Mongoose with TypeScript. Check release-specific documentation before copying operational commands into production. MongoDB is the database; Mongoose is an ODM library, not the MongoDB server or an SQL ORM. Atlas-only features and version-dependent capabilities are explicitly identified.
>
> **Sample project:** A multi-user task management platform containing `users`, `projects`, `tasks`, `assignments`, `comments`, and `payments`.

---

## How to use this book

Read Chapters 1–8 sequentially. Then study aggregation (Chapters 9–12), data modeling and indexing (13–16), transactions and consistency (17–19), and production engineering (20–24). Type commands in `mongosh` unless a code fence says `ts`, `bash`, or `json`. Collections shown in examples are illustrative: insert sample records before running queries. Every index should be validated against actual query patterns and realistic data.

### Table of contents

1. What MongoDB is—and what an ODM does
2. Documents, BSON, identifiers, and architecture
3. Installation, Atlas, Docker, and `mongosh`
4. Collections, validation, and schema design
5. Node.js, TypeScript, and Mongoose setup
6. Create, read, update, and delete (CRUD)
7. Query operators and expressive filters
8. Arrays, nested fields, projection, sorting, pagination
9. Aggregation mental model and pipeline stages
10. Aggregation expressions and accumulator operators
11. `$lookup`, `$unwind`, `$facet`, and complex joins
12. Advanced reporting and real-world pipelines
13. Embedding vs referencing and relationship patterns
14. Index fundamentals and query planning
15. Compound, multikey, text, TTL, partial, and geo indexes
16. `explain()`, execution statistics, and query tuning
17. ACID transactions and sessions
18. Concurrency, atomicity, isolation, and retries
19. Replication, sharding, and distributed consistency
20. Mongoose advanced features and TypeScript patterns
21. Security, backups, deployments, and operations
22. Worked task management API recipes
23. Common mistakes, interviews, and exercises
24. Cheatsheets, glossary, and official references

---

# Chapter 1. What MongoDB Is—and What an ODM Does

## 1.1 The big picture

MongoDB is a document database. Its main unit of storage is a **BSON document**: a set of fields whose values can be strings, numbers, arrays, nested objects, dates, object identifiers, and other types. Documents live in **collections**, and collections live in **databases**.

Compare representations:

```sql
-- Relational-style SQL
SELECT id, title, status FROM tasks WHERE status = 'OPEN';
```

```js
// MongoDB shell
 db.tasks.find({ status: 'OPEN' }, { title: 1, status: 1 });
```

```ts
// Mongoose application code
const tasks = await Task.find({ status: 'OPEN' })
  .select('title status')
  .lean();
```

**Key distinction:** MongoDB's query language is not JavaScript executed on your server. The driver sends structured BSON commands; MongoDB executes them. The JSON-like shell syntax merely makes queries pleasant to write.

## 1.2 ODM vs ORM vs driver

- **ORM** maps program objects to relational tables and rows (e.g. Prisma on PostgreSQL).
- **ODM** maps program objects to document-oriented collections and handles application-side schema definition, casting, validation, methods, and middleware (e.g. Mongoose).
- **Official MongoDB driver** is a lower-level client for directly sending database operations; it does not impose a Mongoose schema layer.

Use Mongoose when schema validation, convenient relations via `populate()`, middleware, and model APIs help. Use the official driver when you want direct server semantics, minimal abstraction, or precise control. Neither replaces designing indexes and database constraints.

## 1.3 Where MongoDB fits

Document databases work well when aggregates are naturally retrieved together, schema evolves, and many records have nested structure. They are not a shortcut around data modeling, referential integrity, or query planning. Avoid deciding between SQL and MongoDB based only on “flexible schema”: ask which relationships, transactions, joins, constraints, and reporting queries your application needs.

## 1.4 A working mental model

```text
HTTP request -> controller -> service -> Mongoose model / driver
                                       |
                                  BSON command
                                       |
                           MongoDB query planner
                                       |
                              indexes + storage
                                       |
                               BSON documents
```

**Checkpoint:** You should be able to state where type checking, schema validation, authorization, and index selection happen. They are separate responsibilities.

---

# Chapter 2. Documents, BSON, Identifiers, and Architecture

## 2.1 A document

```js
{
  _id: ObjectId('65ab1234567890abcdef1234'),
  title: 'Prepare deployment',
  status: 'IN_PROGRESS',
  priority: 3,
  tags: ['backend', 'urgent'],
  assignee: { id: ObjectId('65ab1234567890abcdef0001'), name: 'Maya' },
  createdAt: ISODate('2026-10-01T09:00:00.000Z')
}
```

`_id` is a unique key within a collection and is automatically indexed. `ObjectId` is a BSON type, not just an ordinary string; compare like types. MongoDB has a 16 MiB maximum BSON document size. A single document can contain nested documents and arrays, but unbounded arrays are a data-modeling warning.

## 2.2 Essential BSON types

| Type | Example | Notes |
|---|---|---|
| String | `"OPEN"` | Text, identifiers, status |
| ObjectId | `ObjectId('...')` | Common `_id` and references |
| Date | `ISODate('...')` | UTC instant; display local time in app |
| Boolean | `true` | State flags |
| Int32 / Int64 | `NumberInt(4)` / `NumberLong('4')` | Integer types |
| Double | `2.4` | Binary floating-point |
| Decimal128 | `NumberDecimal('19.99')` | Exact decimal representation for amounts |
| Array | `[1,2,3]` | Multikey index implications |
| Embedded document | `{city:'Pokhara'}` | Atomic with parent document |
| Null | `null` | Different from missing field |

Financial examples should often store minor currency units as integers (e.g. paisa) or deliberately use `Decimal128`; avoid binary floating-point for exact amounts. If you use integers, define rounding and maximum-value limits explicitly.

## 2.3 Logical organization

```text
MongoDB deployment
 └── database: task_platform
      ├── users
      ├── projects
      ├── tasks
      ├── assignments
      └── payments
```

MongoDB does not enforce foreign keys the way PostgreSQL does. A reference such as `taskId` is a convention unless your application enforces its validity.

## 2.4 What happens during a read

MongoDB parses the query, chooses an execution plan, scans an index or collection, may fetch documents, filters/results, and sends the response. A low-latency query usually scans far fewer keys and documents than the size of the collection—but the precise tradeoffs depend on selectivity, caching, projections, and sort order.

---

# Chapter 3. Installation, Atlas, Docker, and `mongosh`

## 3.1 Local deployment using Docker Compose

Development example:

```yaml
services:
  mongo:
    image: mongo:8.0
    ports:
      - "127.0.0.1:27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: root
      MONGO_INITDB_ROOT_PASSWORD: change-me-local-only
    volumes:
      - mongo_data:/data/db
volumes:
  mongo_data:
```

```bash
docker compose up -d
docker compose logs -f mongo
```

Connect:

```bash
mongosh 'mongodb://root:change-me-local-only@127.0.0.1:27017/admin?authSource=admin'
```

**Security:** The password is intentionally a disposable local placeholder, not production guidance. For production, use secret management, a least-privileged application user, restricted networking, TLS, and backups. Pin/test an image tag appropriate to your environment; do not rely on `latest` in reproducible deployments.

## 3.2 Basic shell commands

```js
show dbs
use task_platform
show collections
db.tasks.stats()
db.runCommand({ ping: 1 })
db.tasks.countDocuments({})
```

The first insert will create a collection implicitly if needed; you can also create one explicitly:

```js
db.createCollection('tasks')
```

## 3.3 Atlas

MongoDB Atlas is the managed database service. Create a cluster, database user, and network access rules; obtain a `mongodb+srv://` URI. Configure credentials in environment variables, not source control. In production, prefer private connectivity or tightly scoped permitted IP ranges where available; avoid leaving broad access rules enabled.

```dotenv
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.example.mongodb.net/task_platform?retryWrites=true&w=majority
```

Percent-encode special characters in URI username/password. The URI above is illustrative, not an actual accessible cluster.

## 3.4 Replica sets and transaction prerequisites

Multi-document transactions require a replica set or sharded cluster: a standalone `mongod` is insufficient. A single-node replica set can be used locally for realistic testing. Managed Atlas deployments normally provide replica-set or sharded infrastructure. Do not assume a plain local Docker container can perform multi-document transactions without replica-set configuration.

---

# Chapter 4. Collections, Validation, and Schema Design

## 4.1 Flexible schema does not mean no schema

Documents in one collection may have different fields, but production code benefits from intentional contracts. Validation may exist at multiple layers:

1. API validation (e.g. Zod) gives client-friendly errors.
2. Mongoose validation protects writes made through the model in supported paths.
3. MongoDB collection JSON Schema validation protects the collection from invalid writes even when Mongoose is bypassed.

## 4.2 Database-level JSON Schema

```js
db.createCollection('tasks', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'status', 'projectId'],
      properties: {
        title: { bsonType: 'string', minLength: 1 },
        status: { enum: ['OPEN', 'IN_PROGRESS', 'DONE'] },
        projectId: { bsonType: 'objectId' },
        priority: { bsonType: 'int', minimum: 1, maximum: 5 }
      }
    }
  },
  validationAction: 'error'
});
```

Use `collMod` for changes to an existing validator; plan compatibility when old records or older app versions still exist. Database validation is not identical to application authorization or referential integrity.

## 4.3 Good schema design questions

Ask: Which data is read together? How frequently does it update? Can an embedded array grow without limit? Are records independently owned? How many documents will be modified to complete one business operation? Which fields filter, sort, or group frequently? Which constraints must be unique?

## 4.4 Example collection shapes

```js
// users
{ _id: ObjectId(), name: 'Asha', email: 'asha@example.test', role: 'DEVELOPER' }

// tasks
{
  _id: ObjectId(),
  projectId: ObjectId(),
  title: 'Implement JWT refresh',
  status: 'OPEN',
  priority: 4,
  tags: ['auth'],
  createdAt: new Date(),
  updatedAt: new Date()
}

// assignments
{ _id: ObjectId(), taskId: ObjectId(), userId: ObjectId(), assignedAt: new Date() }
```

These are conceptual shapes; calls to `ObjectId()` without a fixed value in the shell produce independent ids. Link using captured actual ids in real scripts.

---

# Chapter 5. Node.js, TypeScript, and Mongoose Setup

## 5.1 Install

```bash
npm init -y
npm i mongoose dotenv
npm i -D typescript tsx @types/node
npx tsc --init
```

Mongoose supplies its own TypeScript declarations. Use a current compatible Node.js version; consult Mongoose's support matrix before upgrading major versions.

## 5.2 Connect once per process

```ts
// src/database.ts
import mongoose from 'mongoose';
import 'dotenv/config';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required');

export async function connectDatabase() {
  await mongoose.connect(uri!, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 20,
  });
  console.log('MongoDB connected');
}
```

```ts
// src/main.ts
import { connectDatabase } from './database.js';

await connectDatabase();
// Start the HTTP listener only after successful connection.
```

Create a shared connection; do not connect separately on each request. Determine pool sizes from concurrency, DB capacity, service instance count, and measured latency—not a fixed universal number.

## 5.3 Define a model

```ts
// src/models/task.model.ts
import { Schema, model, Types } from 'mongoose';

export interface Task {
  projectId: Types.ObjectId;
  title: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'DONE';
  priority: number;
  tags: string[];
  assigneeId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const taskSchema = new Schema<Task>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'DONE'], default: 'OPEN' },
  priority: { type: Number, min: 1, max: 5, default: 3 },
  tags: { type: [String], default: [] },
  assigneeId: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true, versionKey: '__v' });

export const TaskModel = model<Task>('Task', taskSchema);
```

**Crucial:** TypeScript types are compile-time only. Mongoose casts and validates at runtime, but update operations can have different validation behavior than `save()`.

## 5.4 `ObjectId` validation

```ts
import { Types } from 'mongoose';

function parseObjectId(value: string): Types.ObjectId {
  if (!/^[0-9a-fA-F]{24}$/.test(value)) {
    throw new Error('Invalid ObjectId');
  }
  return new Types.ObjectId(value);
}
```

Do not assume any string is a valid identifier. In aggregation, Mongoose generally does **not** cast pipeline values to schema types; explicitly convert string ids to `ObjectId` when matching an `_id` in a pipeline.

---

# Chapter 6. Create, Read, Update, and Delete (CRUD)

## 6.1 Create

```ts
const task = await TaskModel.create({
  projectId: new Types.ObjectId(projectId),
  title: 'Set up continuous integration',
  priority: 4,
});

await TaskModel.insertMany([
  { projectId: new Types.ObjectId(projectId), title: 'Build API' },
  { projectId: new Types.ObjectId(projectId), title: 'Write tests' },
]);
```

`create()` and `insertMany()` do not have identical middleware semantics. If you depend on middleware, verify behavior of your chosen write API.

## 6.2 Read

```ts
const one = await TaskModel.findById(taskId);
const open = await TaskModel.find({ status: 'OPEN' });
const oldest = await TaskModel.findOne({ status: 'OPEN' })
  .sort({ createdAt: 1 });
const count = await TaskModel.countDocuments({ projectId });
const exists = await TaskModel.exists({ title: 'Write tests' });
```

## 6.3 Updates

```ts
await TaskModel.updateOne(
  { _id: taskId },
  { $set: { status: 'DONE' }, $inc: { priority: 1 } },
  { runValidators: true },
);

const updated = await TaskModel.findOneAndUpdate(
  { _id: taskId },
  { $set: { status: 'IN_PROGRESS' } },
  { new: true, runValidators: true },
);
```

Avoid accidentally replacing a document when you intended a partial update. Use `replaceOne()` deliberately when full replacement is needed. Update validators usually apply to the paths and operators being updated; do not equate them with full-document validation.

## 6.4 Deletes

```ts
await TaskModel.deleteOne({ _id: taskId });
await TaskModel.deleteMany({ status: 'ARCHIVED' });
```

For user-facing systems, think about soft-delete (`deletedAt`) and restore requirements. A soft-delete strategy complicates uniqueness rules and default query filters; document both.

## 6.5 Atomic modification operators

| Operator | Purpose | Example |
|---|---|---|
| `$set` | Replace a field value | `{ $set: { status: 'DONE' } }` |
| `$unset` | Remove field | `{ $unset: { assigneeId: '' } }` |
| `$inc` | Increment atomically | `{ $inc: { views: 1 } }` |
| `$mul` | Multiply numeric field | `{ $mul: { price: 1.1 } }` |
| `$min` / `$max` | Conditionally replace by comparison | `{ $max: { score: 90 } }` |
| `$currentDate` | Write current time | `{ $currentDate: { touchedAt: true } }` |
| `$rename` | Rename field | `{ $rename: { oldName: 'newName' } }` |

**Atomicity rule:** A single-document write is atomic. `find()`, modify in JavaScript, then `save()` may introduce a lost-update race unless you guard the condition or use versioning.

---

# Chapter 7. Query Operators and Expressive Filters

## 7.1 Comparisons

```js
db.tasks.find({ priority: { $gte: 3, $lte: 5 } });
db.tasks.find({ status: { $in: ['OPEN', 'IN_PROGRESS'] } });
db.tasks.find({ status: { $ne: 'DONE' } });
```

`$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, and `$nin` form the common comparison vocabulary.

## 7.2 Boolean operators

```js
db.tasks.find({
  $and: [
    { projectId: someProjectId },
    { $or: [{ priority: 5 }, { status: 'BLOCKED' }] }
  ]
});
```

Fields in the same object are implicitly ANDed. Do not build filters from untrusted raw user objects; allowlist supported fields/operators.

## 7.3 Existence, types, and missing fields

```js
db.tasks.find({ assigneeId: { $exists: false } });
db.tasks.find({ assigneeId: { $type: 'objectId' } });
```

`{ x: null }` matches both explicit null and missing `x`; combine `$exists` or `$type` if the distinction matters.

## 7.4 String patterns

```js
db.tasks.find({ title: { $regex: '^Implement', $options: 'i' } });
```

A leading anchored regex is not equivalent to a case-insensitive full-text index. Arbitrary regex patterns can be expensive and harmful if accepted blindly from users. For production search, compare appropriate text indexes, Atlas Search, or a dedicated search service.

## 7.5 Negation, arrays, and expressions

```js
db.tasks.find({ priority: { $not: { $gte: 4 } } });
db.tasks.find({ tags: { $all: ['backend', 'urgent'] } });
db.tasks.find({ tags: { $size: 2 } });

db.tasks.find({ $expr: { $gt: ['$spentMinutes', '$estimatedMinutes'] } });
```

`$expr` evaluates an aggregation expression as a query predicate. It can be powerful but may have different index eligibility than simple field comparisons.

---

# Chapter 8. Arrays, Nested Fields, Projection, Sorting, Pagination

## 8.1 Dot notation

```js
db.users.find({ 'profile.city': 'Pokhara' });
db.users.find({ 'settings.notifications.email': true });
```

## 8.2 Array queries and `$elemMatch`

```js
db.tasks.find({ tags: 'backend' });

db.orders.find({
  items: { $elemMatch: { productId: 'P1', quantity: { $gte: 2 } } }
});
```

`$elemMatch` ensures multiple predicates apply to the *same* array element. Without it, separate predicates on an array of documents might match different elements.

## 8.3 Array updates

```js
db.tasks.updateOne({ _id: id }, { $addToSet: { tags: 'urgent' } });
db.tasks.updateOne({ _id: id }, { $push: { tags: 'backend' } });
db.tasks.updateOne({ _id: id }, { $pull: { tags: 'obsolete' } });
db.tasks.updateOne({ _id: id }, { $pop: { tags: 1 } });
```

`$addToSet` avoids adding an equal element, but it does not repair preexisting duplicates. `$push` always appends; `$pull` removes matching elements.

## 8.4 Projection

```js
db.tasks.find({ status: 'OPEN' }, { title: 1, priority: 1, _id: 0 });
```

Except for `_id`, ordinary projections generally cannot mix inclusion and exclusion in the same projection document. Projection saves network bandwidth and can support covered queries.

## 8.5 Pagination

```ts
const page = 3;
const limit = 20;
const rows = await TaskModel.find({ status: 'OPEN' })
  .sort({ createdAt: -1, _id: -1 })
  .skip((page - 1) * limit)
  .limit(limit)
  .lean();
```

Large offsets can be costly because the server must advance through skipped results. Prefer cursor/keyset pagination for large feeds:

```ts
const cursorDate = new Date('2026-10-01T00:00:00Z');
const cursorId = new Types.ObjectId('65ab1234567890abcdef1234');

const nextPage = await TaskModel.find({
  status: 'OPEN',
  $or: [
    { createdAt: { $lt: cursorDate } },
    { createdAt: cursorDate, _id: { $lt: cursorId } },
  ],
})
  .sort({ createdAt: -1, _id: -1 })
  .limit(20)
  .lean();
```

A matching compound index (see Chapter 15) helps. A stable secondary `_id` prevents ambiguous ordering for equal timestamps.

---

# Chapter 9. Aggregation: Mental Model and Core Stages

## 9.1 The pipeline model

Aggregation is a sequence of transformations where each stage consumes the previous stage's output. A pipeline may filter, reshape, join, group, or compute documents.

```text
Collection
  -> $match
  -> $project
  -> $group
  -> $sort
  -> Results
```

```js
db.tasks.aggregate([
  { $match: { status: 'DONE' } },
  { $group: { _id: '$projectId', completed: { $sum: 1 } } },
  { $sort: { completed: -1 } }
]);
```

**Interpretation:** Each output document represents a project; `_id` is the grouping key, not necessarily the original document id. `$sum: 1` counts each matched input document.

## 9.2 Fundamental stages

| Stage | What it does | Common use |
|---|---|---|
| `$match` | Filter documents | Search/filter early |
| `$project` | Select/compute fields | Response shape |
| `$set` / `$addFields` | Add computed fields | Derived fields |
| `$unset` | Remove fields | Hide unnecessary fields |
| `$sort` | Order results | Rankings |
| `$limit` | Restrict number | Top N |
| `$skip` | Offset | Small-page pagination |
| `$group` | Group and aggregate | Reports |
| `$count` | Count pipeline results | Total |
| `$unwind` | Expand array elements | Per-item analytics |
| `$lookup` | Join from another collection | Enrichment |
| `$facet` | Parallel subpipelines | Results + totals |
| `$bucket` | Manual ranges | Histogram |
| `$bucketAuto` | Automatic ranges | Distribution |
| `$sortByCount` | Frequency by expression | Tag statistics |
| `$replaceRoot` | Replace document root | Flatten results |
| `$out` / `$merge` | Write aggregation results | Materialization |

## 9.3 `$project` vs `$set`

```js
db.tasks.aggregate([
  {
    $project: {
      title: 1,
      priority: 1,
      isUrgent: { $gte: ['$priority', 4] }
    }
  }
]);
```

`$project` controls output fields. `$set` preserves existing fields while adding/replacing named ones:

```js
{ $set: { isUrgent: { $gte: ['$priority', 4] } } }
```

## 9.4 Pipeline order matters

If you need the top five *projects by completed tasks*, group first then sort and limit. If you limit tasks before grouping, you have changed the question to the count inside only five tasks. Put selective `$match` early when semantically equivalent; the optimizer may also reorder eligible operations.

---

# Chapter 10. Aggregation Expressions and Accumulator Operators

## 10.1 Understand `$`, `$$`, and ordinary names

| Syntax | Meaning | Example |
|---|---|---|
| `'$field'` | Read a field from current document | `'$priority'` |
| `'$$variable'` | Pipeline variable or system variable | `'$$taskId'` |
| `_id` in `$group` | Grouping key | `_id: '$status'` |
| `$sum` | Operator name | `{ $sum: 1 }` |

In a `$lookup` subpipeline, `let` defines variables referenced via `$$` and, commonly, `$expr`.

## 10.2 Numeric reports

```js
db.payments.aggregate([
  { $match: { status: 'PAID' } },
  {
    $group: {
      _id: '$currency',
      payments: { $sum: 1 },
      totalMinor: { $sum: '$amountMinor' },
      averageMinor: { $avg: '$amountMinor' },
      smallestMinor: { $min: '$amountMinor' },
      largestMinor: { $max: '$amountMinor' }
    }
  }
]);
```

Do not add amounts in different currencies into a single meaningless total. For large integer totals, understand BSON numeric ranges and driver serialization.

## 10.3 Distinguish accumulators

`$sum`, `$avg`, `$min`, `$max`, `$first`, `$last`, `$push`, `$addToSet`, `$stdDevPop`, and `$stdDevSamp` are common accumulators. `$push` collects values including duplicates; `$addToSet` creates a distinct set (output order is not guaranteed). `$first` and `$last` refer to document order, so make ordering deterministic if you care about earliest/latest.

```js
db.tasks.aggregate([
  { $sort: { updatedAt: -1, _id: -1 } },
  {
    $group: {
      _id: '$projectId',
      mostRecentlyUpdatedTask: { $first: '$title' },
      taskTitles: { $push: '$title' },
      distinctStatuses: { $addToSet: '$status' }
    }
  }
]);
```

## 10.4 Conditional aggregation

```js
db.tasks.aggregate([
  {
    $group: {
      _id: '$projectId',
      total: { $sum: 1 },
      done: {
        $sum: { $cond: [{ $eq: ['$status', 'DONE'] }, 1, 0] }
      },
      open: {
        $sum: { $cond: [{ $eq: ['$status', 'OPEN'] }, 1, 0] }
      }
    }
  },
  {
    $set: {
      completionPercent: {
        $cond: [
          { $eq: ['$total', 0] }, 0,
          { $multiply: [{ $divide: ['$done', '$total'] }, 100] }
        ]
      }
    }
  }
]);
```

## 10.5 Date, string, and array expressions

```js
{
  $project: {
    month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Kathmandu' } },
    normalizedTitle: { $toLower: '$title' },
    tagCount: { $size: { $ifNull: ['$tags', []] } },
    displayName: { $concat: ['$firstName', ' ', '$lastName'] }
  }
}
```

Other valuable expressions include `$map`, `$filter`, `$reduce`, `$arrayElemAt`, `$slice`, `$ifNull`, `$switch`, `$dateTrunc`, and `$dateDiff`. Verify each input's type and behavior on missing or null fields.

## 10.6 `$map` and `$filter`

```js
{
  $project: {
    highPriorityItems: {
      $filter: {
        input: { $ifNull: ['$items', []] },
        as: 'item',
        cond: { $gte: ['$$item.priority', 4] }
      }
    },
    normalizedTags: {
      $map: {
        input: { $ifNull: ['$tags', []] },
        as: 'tag',
        in: { $toLower: '$$tag' }
      }
    }
  }
}
```

Here `$$item` and `$$tag` are local variable bindings declared by `as`.

---

# Chapter 11. `$lookup`, `$unwind`, `$facet`, and Complex Joins

## 11.1 Basic `$lookup`

Assume `tasks.assigneeId` refers to `users._id`.

```js
db.tasks.aggregate([
  {
    $lookup: {
      from: 'users',
      localField: 'assigneeId',
      foreignField: '_id',
      as: 'assignee'
    }
  },
  { $unwind: { path: '$assignee', preserveNullAndEmptyArrays: true } },
  { $project: { title: 1, status: 1, 'assignee.name': 1, 'assignee.email': 1 } }
]);
```

`$lookup` produces an **array**, even when there is at most one match. `$unwind` converts each array element into a separate output document. Without `preserveNullAndEmptyArrays`, tasks without assignees disappear.

## 11.2 Joining independent `tasks` and `assignments`

This is a common backend pattern: the `tasks` collection has no `assignment` field, while `assignments.taskId` points to the task. Start from `tasks` and join *outward*.

```js
db.tasks.aggregate([
  { $match: { status: 'OPEN' } },
  {
    $lookup: {
      from: 'assignments',
      localField: '_id',
      foreignField: 'taskId',
      as: 'assignments'
    }
  },
  {
    $lookup: {
      from: 'users',
      localField: 'assignments.userId',
      foreignField: '_id',
      as: 'assignees'
    }
  },
  { $project: { title: 1, assignments: 1, 'assignees.name': 1 } }
]);
```

If assignments are historical, add an active-state condition or timestamp-aware selection; do not assume all joined assignments are “current”. Index `assignments.taskId`, and consider the compound index needed for active/latest selection.

## 11.3 Correlated `$lookup` with `let` + `pipeline`

```js
db.tasks.aggregate([
  {
    $lookup: {
      from: 'assignments',
      let: { currentTaskId: '$_id' },
      pipeline: [
        { $match: { $expr: { $eq: ['$taskId', '$$currentTaskId'] } } },
        { $match: { active: true } },
        { $sort: { assignedAt: -1, _id: -1 } },
        { $limit: 1 },
        { $project: { _id: 1, userId: 1, assignedAt: 1 } }
      ],
      as: 'currentAssignment'
    }
  },
  { $set: { currentAssignment: { $first: '$currentAssignment' } } }
]);
```

Meaning: `$_id` comes from the current **outer task**, `$$currentTaskId` is the variable passed into the **inner assignments pipeline**, and `$taskId` comes from each **assignment** document. The correlated form is powerful but may be more expensive than a simple equality lookup; inspect actual plans.

## 11.4 `$facet`: paginated data and total count

```js
db.tasks.aggregate([
  { $match: { projectId: projectObjectId, status: 'OPEN' } },
  { $sort: { createdAt: -1, _id: -1 } },
  {
    $facet: {
      data: [ { $skip: 20 }, { $limit: 10 } ],
      metadata: [ { $count: 'total' } ]
    }
  },
  {
    $project: {
      data: 1,
      total: { $ifNull: [{ $first: '$metadata.total' }, 0] }
    }
  }
]);
```

All facets receive the same input. Here, `data` paginates while `metadata` counts. Put selective `$match` before `$facet` so indexes may help. `$facet` has a 100 MB intermediate output-document limit that cannot be bypassed with `allowDiskUse`, and the final result is limited by the BSON document size limit. A separate count query can be better for some workloads.

## 11.5 `$unwind` caveat

```js
{ $unwind: { path: '$tags', includeArrayIndex: 'tagIndex' } }
```

A task with three tags becomes three rows. Aggregating after unwinding may multiply counts accidentally; distinguish *number of tags* from *number of tasks*.

---

# Chapter 12. Advanced Reporting and Real-World Pipelines

## 12.1 Status dashboard

```ts
const report = await TaskModel.aggregate([
  { $match: { projectId: new Types.ObjectId(projectId) } },
  {
    $group: {
      _id: '$status',
      count: { $sum: 1 },
      avgPriority: { $avg: '$priority' }
    }
  },
  { $sort: { count: -1 } }
]);
```

Remember that aggregation in Mongoose does not generally cast `projectId` for you.

## 12.2 Revenue per month

```js
db.payments.aggregate([
  { $match: { status: 'PAID', currency: 'NPR' } },
  {
    $group: {
      _id: {
        $dateToString: {
          format: '%Y-%m',
          date: '$paidAt',
          timezone: 'Asia/Kathmandu'
        }
      },
      revenueMinor: { $sum: '$amountMinor' },
      transactions: { $sum: 1 }
    }
  },
  { $sort: { _id: 1 } }
]);
```

Use the business timezone intentionally; grouping by UTC month and grouping by Nepal-local month can differ near midnight at month boundaries.

## 12.3 Group by task priority bands

```js
db.tasks.aggregate([
  {
    $bucket: {
      groupBy: '$priority',
      boundaries: [1, 3, 5, 6],
      default: 'other',
      output: { count: { $sum: 1 } }
    }
  }
]);
```

Buckets are lower-bound inclusive and upper-bound exclusive. So priority `5` belongs to `[5,6)`.

## 12.4 Top tags

```js
db.tasks.aggregate([
  { $unwind: '$tags' },
  { $sortByCount: '$tags' },
  { $limit: 10 }
]);
```

This reports the frequency of tag occurrences, not necessarily unique tasks if duplicate tags are permitted.

## 12.5 Running totals and window functions

`$setWindowFields` enables ordered window computations on supported server versions.

```js
db.payments.aggregate([
  { $match: { status: 'PAID', currency: 'NPR' } },
  {
    $setWindowFields: {
      partitionBy: '$customerId',
      sortBy: { paidAt: 1, _id: 1 },
      output: {
        runningSpend: {
          $sum: '$amountMinor',
          window: { documents: ['unbounded', 'current'] }
        }
      }
    }
  }
]);
```

Window functions preserve individual rows while adding group-aware metrics; `$group` collapses rows.

## 12.6 Materialized reporting

For costly dashboards updated every few minutes, precompute aggregates using scheduled jobs or event-driven workers and store them in a read-model collection. `$merge` can persist aggregation results, but design unique keys, idempotence, failure handling, and freshness semantics. Avoid running huge unindexed aggregations for every HTTP request.

---

# Chapter 13. Embedding vs Referencing and Relationship Patterns

## 13.1 One-to-one

Embed when the child has no independent lifecycle:

```js
{ _id: userId, name: 'Maya', profile: { city: 'Dharan', bio: 'Developer' } }
```

Reference when access/security/lifecycle differs:

```js
// users
{ _id: userId, name: 'Maya' }
// userSettings
{ _id: settingsId, userId, theme: 'dark' }
```

## 13.2 One-to-many

**Embedding**: an order with a bounded number of line items that is almost always read as a whole. **Referencing**: a task with potentially thousands of comments (independent pagination and frequent writes).

```js
// comments
{ _id: ObjectId(), taskId: taskObjectId, userId: userObjectId, body: 'Reviewed' }
```

## 13.3 Many-to-many

Use an assignment/join collection when a task can have many users and users can have many tasks:

```js
{ _id: ObjectId(), taskId: ObjectId(), userId: ObjectId(), role: 'REVIEWER' }
```

```js
db.assignments.createIndex({ taskId: 1, userId: 1 }, { unique: true });
db.assignments.createIndex({ userId: 1, taskId: 1 });
```

The first prevents duplicate task-user pairs; the second speeds the opposite traversal direction. Adjust uniqueness rules if reassignment history requires multiple records per pair.

## 13.4 Avoid unbounded embedded arrays

Bad fit:

```js
{ _id: taskId, comments: [ /* grows indefinitely */ ] }
```

Consequences may include increasing document size, write contention, excessive transfer, and eventually the 16 MiB limit. Put comments in a separate indexed collection for large cardinality.

## 13.5 Denormalization

You may copy an assignee display name onto a task to avoid frequently joining users. That is a **derived snapshot**: decide how it will be synchronized and whether historical or current names should display. Duplicating small frequently read fields can help, but create explicit update/invalidation rules.

## 13.6 Schema versioning

```js
{ schemaVersion: 2, title: '...', metadata: { origin: 'web' } }
```

For rolling changes, make new code read old/new shapes, backfill records, then tighten validation; do not assume deployment and data migration are instantaneous.

---

# Chapter 14. Index Fundamentals and Query Planning

## 14.1 What is an index?

An index is a data structure that lets the database locate records without scanning all documents. A common MongoDB index is B-tree-based. Indexes accelerate suitable searches and sorts at the cost of memory/storage, write amplification, and maintenance.

```js
db.tasks.createIndex({ status: 1 });
db.tasks.createIndex({ createdAt: -1 });
```

`1` represents ascending index-key order; `-1` descending. The correct index depends on **filter predicates + sort + projection + actual cardinality**, not the field name alone.

## 14.2 The cost model

Imagine one million tasks, but only two hundred have a particular `projectId` and `status`. A useful index can reduce the candidates examined from a million to a small subset. But an index on a field with very few distinct values (e.g. boolean) may be unhelpful on its own. Always measure.

## 14.3 Covered queries

A query is covered when the index contains everything needed for predicates and projected fields and avoids document fetches, subject to MongoDB's coverage rules. Explain plans with `totalDocsExamined: 0` are a useful signal. Example:

```js
db.tasks.createIndex({ projectId: 1, status: 1, title: 1 });

db.tasks.find(
  { projectId: projectObjectId, status: 'OPEN' },
  { _id: 0, title: 1 }
);
```

The absence of `_id` in the projection matters unless `_id` is part of the index.

## 14.4 Index cardinality and selectivity

- **Cardinality**: number of distinct indexed values.
- **Selectivity**: fraction of records satisfying a filter; highly selective equality filters often benefit greatly from indexes.
- **Write amplification**: every insert/update/delete may require index maintenance.

Do not build an index for every field automatically. Prefer indexes based on measured user-facing access patterns.

---

# Chapter 15. Compound, Multikey, Text, TTL, Partial, and Geo Indexes

## 15.1 Compound indexes and ESR

ESR = **Equality → Sort → Range** is a practical starting heuristic for index key ordering. Validate exceptions with `explain()`.

Query:

```js
db.tasks.find({ projectId: projectObjectId, status: 'OPEN', priority: { $gte: 3 } })
  .sort({ createdAt: -1, _id: -1 });
```

Candidate index:

```js
db.tasks.createIndex({ projectId: 1, status: 1, createdAt: -1, _id: -1, priority: 1 });
```

Equality keys first, then sort keys, then range key. Depending on selectivity, priority-first may perform better despite requiring extra sorting. Compare plans on real data.

## 15.2 Index prefixes

An index `{ projectId: 1, status: 1, createdAt: -1 }` can often serve a query on `projectId` alone or `projectId` + `status`. It is generally less helpful for a query on `status` alone because the leading key is absent. Sort coverage has additional conditions. This is the **leftmost-prefix principle**, not a promise that every prefix query will be optimal.

## 15.3 Unique indexes

```js
db.users.createIndex({ emailNormalized: 1 }, { unique: true });
```

A unique index is a **database guarantee**, unlike a pre-insert `findOne()` check that can race. Normalize emails consistently and decide your collation/case-sensitivity policy. Existing duplicates must be resolved before index creation.

## 15.4 Partial indexes

```js
db.users.createIndex(
  { emailNormalized: 1 },
  { unique: true, partialFilterExpression: { deletedAt: { $exists: false } } }
);
```

This is one possible design for “unique among non-deleted users”. Queries only benefit from a partial index when the query predicate implies the partial filter. Verify expected behavior with actual field conventions and queries.

## 15.5 Sparse indexes

A sparse index skips documents lacking the indexed field. Sparse and partial indexes are related but not interchangeable. Partial indexes are often more expressive and should be considered when the inclusion rule needs more control.

## 15.6 Multikey indexes

```js
db.tasks.createIndex({ tags: 1 });
```

When `tags` is an array, MongoDB indexes array elements. Multikey indexes have special limitations, including restrictions on indexing multiple array fields in the same compound index for a document. Do not assume an index on an array behaves exactly like one on a scalar.

## 15.7 TTL indexes

```js
db.loginTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

TTL cleanup happens asynchronously; expiration is **not** a precise authorization mechanism. When verifying a token, check `expiresAt > now` in your application/database logic even if a TTL index exists.

## 15.8 Text indexes and Atlas Search

```js
db.tasks.createIndex({ title: 'text', description: 'text' });
db.tasks.find({ $text: { $search: 'payment error' } });
```

MongoDB's built-in text search is different from Atlas Search, which supports more advanced search use cases. Some Atlas Search features require Atlas-specific setup. Consult current Atlas Search documentation before designing production relevance ranking or autocomplete.

## 15.9 Geospatial indexes

```js
db.places.createIndex({ location: '2dsphere' });
// GeoJSON point: coordinates are [longitude, latitude]
```

```js
{
  name: 'Office',
  location: { type: 'Point', coordinates: [83.9856, 28.2096] }
}
```

Use GeoJSON coordinate order correctly; swapping latitude and longitude is a frequent bug.

## 15.10 Collation and case-insensitive matching

Index and query collation must align for relevant string comparisons. For case-insensitive lookups, you may use normalized fields, a collation-aware index, or search-specific indexing depending on exact semantics and locale requirements.

---

# Chapter 16. `explain()`, Execution Statistics, and Query Tuning

## 16.1 Explain a query

```js
db.tasks.find({ projectId: projectObjectId, status: 'OPEN' })
  .sort({ createdAt: -1 })
  .explain('executionStats');
```

Look for `winningPlan`, `IXSCAN`, `COLLSCAN`, `FETCH`, `SORT`, `totalKeysExamined`, `totalDocsExamined`, `nReturned`, and execution time. Explain output layout differs across MongoDB versions and execution engines. Use it to reason, not as a fixed JSON shape.

## 16.2 Diagnose common patterns

| Observation | Possible meaning | Next step |
|---|---|---|
| `COLLSCAN` | Collection scan | Check useful indexes or low selectivity |
| `IXSCAN` | Index scan | Check keys examined vs returned |
| Large `totalDocsExamined` | Excess document fetches | Rework index/projection/filter |
| Explicit blocking `SORT` | Index not satisfying sort | Test compound index |
| High `keysExamined / nReturned` | Many candidates rejected | Improve key order/selectivity |
| Good plan, still slow | Network, locks, IO, large results | Profile end-to-end |

A collection scan on a tiny collection can be perfectly fine; do not optimize blindly for the existence of `IXSCAN`.

## 16.3 Explain an aggregation

```js
db.tasks.explain('executionStats').aggregate([
  { $match: { status: 'OPEN' } },
  { $sort: { createdAt: -1 } },
  { $limit: 25 }
]);
```

The optimizer may push some stages into a query plan. `$lookup` may use indexes on the foreign collection. An early `$match` and compatible `$sort` often help, but stages such as `$unwind`, `$group`, or `$project` can change which index optimizations remain available.

## 16.4 Practical tuning workflow

1. Capture the exact query and frequency from metrics.
2. Check result size and application latency.
3. Run `explain('executionStats')` on representative data.
4. Build a candidate index in a safe environment.
5. Compare examined keys/docs and timings.
6. Measure added write/index maintenance cost.
7. Roll out intentionally and monitor regression.

## 16.5 Avoid N+1 queries

Bad:

```ts
const tasks = await TaskModel.find().lean();
for (const task of tasks) {
  // One assignment query for every task: N+1 calls.
  await AssignmentModel.find({ taskId: task._id });
}
```

Prefer a batched `$in`, correctly configured `populate()`, or a `$lookup` aggregation. Choose based on cardinality, filter placement, response shape, and whether joins can be avoided by document design.

---

# Chapter 17. ACID Transactions and Sessions

## 17.1 ACID explained

- **Atomicity:** all transactional writes commit together or abort together.
- **Consistency:** successful transactions preserve constraints that *you and the database actually enforce*.
- **Isolation:** concurrent operations have defined visibility; you must understand MongoDB's snapshot behavior and conflict semantics.
- **Durability:** acknowledged writes persist according to configured write concern and infrastructure guarantees.

Single-document MongoDB writes are atomic even without a multi-document transaction. Use multi-document transactions only when the business invariant spans multiple records.

## 17.2 Mongoose transaction example

```ts
import mongoose from 'mongoose';

async function assignTask(taskId: Types.ObjectId, userId: Types.ObjectId) {
  return mongoose.connection.transaction(async (session) => {
    const task = await TaskModel.findOneAndUpdate(
      { _id: taskId, status: { $ne: 'DONE' } },
      { $set: { assigneeId: userId } },
      { session, new: true, runValidators: true },
    );
    if (!task) throw new Error('Task not assignable');

    await AssignmentModel.create([{
      taskId, userId, active: true, assignedAt: new Date(),
    }], { session });

    return task;
  });
}
```

All database operations that must participate in a transaction must use its **session**. This example assumes an `AssignmentModel` exists. Additional constraints/indexes may be needed to ensure a single active assignment per task.

## 17.3 Native driver example

```ts
const session = client.startSession();
try {
  await session.withTransaction(async () => {
    await db.collection('accounts').updateOne(
      { _id: fromId, balanceMinor: { $gte: amountMinor } },
      { $inc: { balanceMinor: -amountMinor } },
      { session },
    );
    await db.collection('accounts').updateOne(
      { _id: toId },
      { $inc: { balanceMinor: amountMinor } },
      { session },
    );
  });
} finally {
  await session.endSession();
}
```

**Important:** The illustration is not yet a safe money transfer! It must check `matchedCount` for *both* updates, validate account existence and amount, implement idempotency, and define ledger/audit rules. If the source update matches zero documents, throw so the transaction aborts. Callback transaction helpers may retry, so do not perform non-idempotent external side effects inside the callback.

## 17.4 Transactions are not a universal default

Transactions can incur coordination, write conflicts, additional resource usage, and retry complexity. Prefer a single-document atomic operator when you can express the invariant within one document. Keep transactions short and avoid HTTP calls/email/third-party payments inside them.

## 17.5 Read and write concerns

Read concern controls guarantees about data visibility; write concern controls acknowledgment/durability requirements. Transaction behavior also depends on replica-set configuration, concern settings, commit semantics, and server version. For critical writes, evaluate `majority` concerns and the official transaction documentation rather than assuming defaults satisfy every durability requirement.

---

# Chapter 18. Concurrency, Atomicity, Isolation, and Retries

## 18.1 The lost-update example

Two requests read `stock = 1`, both decide to decrement, and both attempt a write. Naively assigning an absolute `stock` value can lose an update. Use a conditional atomic update:

```ts
const result = await InventoryModel.updateOne(
  { _id: productId, stock: { $gte: quantity } },
  { $inc: { stock: -quantity } },
);
if (result.modifiedCount !== 1) {
  throw new Error('Insufficient stock or product missing');
}
```

The predicate and decrement occur atomically for the single document.

## 18.2 Optimistic concurrency

Use a version field to reject stale writes:

```ts
const result = await TaskModel.updateOne(
  { _id: taskId, version: expectedVersion },
  { $set: { title: newTitle }, $inc: { version: 1 } },
);
if (result.modifiedCount === 0) throw new Error('Version conflict');
```

Mongoose's `optimisticConcurrency` schema option uses version checking for certain `save()` workflows; it is not a blanket guarantee for every query update API. Understand which write path you actually use.

## 18.3 Unique indexes prevent duplicate races

```js
db.assignments.createIndex(
  { taskId: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);
```

This index prevents two active assignment documents for one task (assuming your active flag is exactly `true` on current assignments). A `findOne()` check before `insertOne()` alone cannot guarantee uniqueness under concurrency.

## 18.4 Retry discipline

Retry only known transient failures with bounded attempts, backoff, and observability. MongoDB transaction helpers can automatically retry some transaction cases. Do **not** blindly retry arbitrary HTTP/business operations; use an idempotency key for payment or job creation and uniquely index that key.

## 18.5 Change streams are not queues

Change streams can notify consumers of database changes on supported deployments. They are useful for projections and integrations, but they are not a substitute for guaranteed application-level job execution without designing resume tokens, failure recovery, ordering, idempotency, and downstream reliability.

---

# Chapter 19. Replication, Sharding, and Distributed Consistency

## 19.1 Replica sets

A replica set typically has one primary and one or more secondaries. Writes target the primary; secondaries replicate the oplog. Elections can change the primary after failures. Replica sets support high availability but do not guarantee zero downtime or zero replication lag.

```text
Client -> Primary -> Oplog replication -> Secondary A
                                \-----> Secondary B
```

## 19.2 Read preference

`primary` favors up-to-date primary reads under supported consistency settings; secondary reads may lag. Decide whether stale reads are acceptable. Read preference alone does not specify every desired consistency guarantee.

## 19.3 Sharding

Sharding partitions a collection across multiple shards using a shard key. Choosing a shard key requires evaluating cardinality, distribution, query routing, write hotspots, and expected growth. A monotonically increasing shard key may concentrate writes. An overly random key can distribute writes while making common range queries costly.

```text
Application -> mongos router -> shard A / shard B / shard C
```

## 19.4 Cross-shard implications

Queries that identify shard-key values can be targeted; others may scatter across shards. Cross-shard operations and transactions can carry additional overhead. Unique index and transaction rules differ depending on sharding and server version. Consult the manual before choosing global uniqueness guarantees in a sharded collection.

## 19.5 Consistency requirements

Translate business claims into explicit invariants: “a task has at most one active owner,” “money cannot go negative,” “a completed payment is reported once.” Decide whether the rule is enforced with document design, conditional writes, unique indexes, transactions, or event-driven compensation.

---

# Chapter 20. Advanced Mongoose and TypeScript Patterns

## 20.1 `lean()`

```ts
const rows = await TaskModel.find({ status: 'OPEN' }).lean();
```

`lean()` returns plain objects, reducing hydration overhead, but the returned documents do not have normal Mongoose document methods, change tracking, getters/virtual behavior in the same way as hydrated documents, or `save()`. Do not use it when you need document-specific behavior.

## 20.2 `populate()`

```ts
const tasks = await TaskModel.find({ status: 'OPEN' })
  .populate({ path: 'assigneeId', select: 'name email' })
  .lean();
```

`populate()` is a Mongoose application-level feature; it is not the same API as server-side `$lookup`. Consider response size, query count, and access controls. Never populate all fields automatically.

## 20.3 Middleware

```ts
taskSchema.pre('save', function () {
  this.title = this.title.trim();
});
```

Document middleware such as `save` does not automatically run for `updateOne` or `findOneAndUpdate` in the same way. Middleware is useful for local invariants, but hidden side effects in hooks are hard to debug. Password hashing belongs on well-defined credential-change paths; ensure updates cannot bypass it.

## 20.4 `bulkWrite()`

```ts
await TaskModel.bulkWrite([
  { updateOne: { filter: { _id: id1 }, update: { $set: { status: 'DONE' } } } },
  { updateOne: { filter: { _id: id2 }, update: { $inc: { priority: 1 } } } },
]);
```

Bulk operations can reduce round trips. Their validation and middleware behavior differs from individual model operations. Use ordered/unordered modes intentionally, inspect partial failures, and watch batch/document limits.

## 20.5 Schema indexes

```ts
taskSchema.index({ projectId: 1, status: 1, createdAt: -1 });
taskSchema.index({ assigneeId: 1, status: 1 });
```

In many production systems, manage index creation using an explicit migration/deployment procedure instead of automatically building indexes on every application startup. `autoIndex` settings and deployment practices should be deliberate.

## 20.6 Methods, statics, virtuals, and discriminators

- **Instance method:** behavior on a hydrated document.
- **Static method:** model-level helper operation.
- **Virtual:** derived property not directly persisted, or virtual population.
- **Discriminator:** shared base collection schema with distinct model shapes.

These features are useful but should not hide complex service-layer business rules. Keep models understandable and test runtime behavior independently from TypeScript inference.

## 20.7 Safe application boundaries

Recommended layers:

```text
routes -> request validator -> controller -> service
      -> repository/model -> MongoDB
```

Validate untrusted strings, IDs, filter values, sort field names, and pagination limits before forming queries. Authorize **which records** a user can access, not just which route they can call.

---

# Chapter 21. Security, Backups, Deployments, and Operations

## 21.1 Injection and untrusted filters

Unsafe pattern:

```ts
// Danger: if req.body is unrestricted, clients may supply operators.
await UserModel.findOne(req.body);
```

Safer approach:

```ts
const email = String(req.body.email ?? '').trim().toLowerCase();
if (!email || email.length > 254) throw new Error('Invalid email');
const user = await UserModel.findOne({ emailNormalized: email });
```

Use Zod (or comparable runtime validation), allowlisted query shapes, strict authorization, and Mongoose's current query-sanitization guidance as defense in depth. Sanitization alone does not replace field-level authorization.

## 21.2 Secrets and least privilege

Never commit connection strings or credentials. Create scoped DB users, rotate secrets, enable appropriate TLS, restrict inbound connections, and distinguish read/write app permissions from admin permissions. Do not expose database ports to the public internet without a clear security design.

## 21.3 Backups are not just snapshots

A backup strategy includes a recovery point objective (RPO), recovery time objective (RTO), retention policy, encryption, and **restore tests**. Configure managed backups or supported self-managed tooling and periodically rehearse recovery from accidental deletion and deployment mistakes.

## 21.4 Monitoring

Track query latency percentiles, slow operations, connection counts, pool saturation, replication lag, storage and memory trends, index sizes, CPU/IO, lock/transaction conflict rates, and failed operations. Pair database metrics with request tracing, not only server log messages.

## 21.5 Migrations for a schema-flexible database

MongoDB does not automatically migrate existing documents when your Mongoose schema changes. Use versioned migration scripts or controlled batches with resumability. Roll out backward-compatible readers first, backfill, then tighten validation and remove legacy shapes.

## 21.6 Lifecycle and timeouts

Use request timeouts, operation `maxTimeMS` where appropriate, bounded concurrency, connection pooling, and graceful shutdown. Avoid unlimited in-memory aggregation output or loading millions of documents into Node.js just to compute a count.

## 21.7 Operational checklist

- Is the DB private or access-limited, authenticated, and TLS-protected?
- Are indexes reviewed and query plans tested?
- Can credentials rotate without code changes?
- Are backups restorable and alerts actionable?
- Is sensitive data excluded from logs and analytics?
- Are data retention and privacy deletion policies implemented?
- Are background workers idempotent?
- Are failures and transaction conflicts observable?

---

# Chapter 22. Worked Task Management API Recipes

## 22.1 Model relationships

```text
User (1) ----< Assignment >---- (1) Task
Project (1) ------------------< Task
Task (1) ---------------------< Comment
User (1) ---------------------< Comment
Project (1) ------------------< Payment
```

An assignment may have a `role`, `active` flag, and timestamps. If historical assignments are retained, a partial unique index may enforce at most one active primary owner per task.

## 22.2 Define assignment schema

```ts
import { Schema, model, Types } from 'mongoose';

interface Assignment {
  taskId: Types.ObjectId;
  userId: Types.ObjectId;
  active: boolean;
  assignedAt: Date;
}

const assignmentSchema = new Schema<Assignment>({
  taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  active: { type: Boolean, default: true },
  assignedAt: { type: Date, default: Date.now },
});

assignmentSchema.index({ taskId: 1, active: 1, assignedAt: -1 });
assignmentSchema.index({ userId: 1, active: 1 });
export const AssignmentModel = model<Assignment>('Assignment', assignmentSchema);
```

## 22.3 Query current assignee with aggregation

```ts
const pipeline = [
  { $match: { projectId: new Types.ObjectId(projectId) } },
  { $sort: { createdAt: -1 as const, _id: -1 as const } },
  { $limit: 30 },
  {
    $lookup: {
      from: 'assignments',
      let: { task: '$_id' },
      pipeline: [
        { $match: { active: true, $expr: { $eq: ['$taskId', '$$task'] } } },
        { $sort: { assignedAt: -1 as const, _id: -1 as const } },
        { $limit: 1 },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $set: { user: { $first: '$user' } } },
        { $project: { _id: 0, userId: 1, assignedAt: 1, 'user.name': 1 } }
      ],
      as: 'currentAssignment'
    }
  },
  { $set: { currentAssignment: { $first: '$currentAssignment' } } },
  { $project: { title: 1, status: 1, priority: 1, currentAssignment: 1 } }
];

const tasks = await TaskModel.aggregate(pipeline);
```

This returns tasks with optional current assignment details. It **does not** guarantee one active assignment exists: enforce the invariant with a suitable unique index or carefully designed transaction/write path.

## 22.4 Combined dashboard endpoint

```ts
const [dashboard] = await TaskModel.aggregate([
  { $match: { projectId: new Types.ObjectId(projectId) } },
  {
    $facet: {
      statusCounts: [
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ],
      highPriority: [
        { $match: { priority: { $gte: 4 } } },
        { $sort: { priority: -1, createdAt: -1 } },
        { $limit: 5 },
        { $project: { title: 1, priority: 1 } }
      ],
      total: [{ $count: 'value' }]
    }
  },
  { $set: { totalTasks: { $ifNull: [{ $first: '$total.value' }, 0] } } },
  { $unset: 'total' }
]);
```

One pipeline gives counts and a small high-priority list. Index `projectId` first; evaluate whether separate specialized queries outperform the facet for your dataset.

## 22.5 End-to-end index plan

```js
db.tasks.createIndex({ projectId: 1, createdAt: -1, _id: -1 });
db.tasks.createIndex({ projectId: 1, status: 1, createdAt: -1, _id: -1 });
db.assignments.createIndex({ taskId: 1, active: 1, assignedAt: -1 });
db.assignments.createIndex({ userId: 1, active: 1 });
db.comments.createIndex({ taskId: 1, createdAt: -1, _id: -1 });
```

Do not deploy all these indexes without verifying redundancy, query frequency, and write cost. Check existing indexes using `db.tasks.getIndexes()` before building new ones.

---

# Chapter 23. Common Mistakes, Interviews, and Exercises

## 23.1 Frequent mistakes

1. **String vs ObjectId:** Aggregation does not automatically cast a string `_id` as Mongoose `find()` may.
2. **`$lookup` result is an array:** Use `$first` or `$unwind` only when cardinality semantics permit.
3. **`$unwind` changes row counts:** Count unique parent documents deliberately.
4. **Index everything:** Excess indexes cost writes, storage, and RAM.
5. **Transactions on standalone MongoDB:** Multi-document transactions require replica-set or sharded deployment.
6. **Skipping session on one operation:** That write is outside your intended transaction.
7. **`lean()` then `save()`:** Plain objects have no Mongoose `save()` method.
8. **Trusting API-submitted query objects:** Dangerous operators and unauthorized filters can leak data.
9. **Using TTL as exact expiration authorization:** TTL removal is asynchronous.
10. **Using `skip` for deep pagination:** Keyset pagination often scales better.
11. **Assuming references enforce foreign keys:** You must enforce integrity yourself.
12. **Writing more than one currency into one sum:** Financial metrics need explicit currency semantics.
13. **Missing unique indexes:** “Check then insert” races under load.
14. **Running unlimited queries in parallel in a transaction:** Operations on the same transaction/session must be sequenced as supported by the driver; avoid `Promise.all` inside Mongoose transactions.
15. **Confusing Mongoose validation with DB constraints:** They protect different paths.

## 23.2 Interview Q&A

**Q1: MongoDB vs PostgreSQL?**  
MongoDB stores documents and supports embedded structures; PostgreSQL is relational with SQL and mature relational constraints. Choose based on queries, invariants, and operational requirements.

**Q2: What is BSON?**  
Binary-encoded document format with types such as ObjectId, Date, Decimal128, and arrays.

**Q3: What is `$lookup`?**  
An aggregation stage that adds matching documents from a foreign collection as an array.

**Q4: `$lookup` vs `populate()`?**  
`$lookup` is server-side aggregation; `populate()` is a Mongoose abstraction for resolving references.

**Q5: Why use `$expr`?**  
It lets a filter evaluate expressions, including comparisons involving fields and aggregation variables.

**Q6: What do `$` and `$$` mean?**  
`$field` accesses a field; `$$variable` accesses a defined/system variable.

**Q7: What is `$facet`?**  
Parallel subpipelines consuming the same input, often used for paginated data and counts.

**Q8: What is a compound index?**  
An index over multiple fields where key order affects filters/sorts.

**Q9: Why is a unique index important?**  
It enforces uniqueness even when concurrent requests race.

**Q10: Single-document vs multi-document atomicity?**  
A single write to one document is atomic; coordinated writes across documents need a transaction or another consistency design.

**Q11: What is the N+1 problem?**  
One initial query followed by one extra query per result. Batch or join related data.

**Q12: What is a covered query?**  
A query satisfied by index entries without fetching full documents.

**Q13: What is replication lag?**  
Delay between writes on the primary and their presence on secondaries.

**Q14: What is an idempotency key?**  
A request identifier used to prevent duplicate logical operations when requests retry.

**Q15: Why prefer embedding?**  
When data is bounded and read/updated as one aggregate, embedding supports fewer joins and single-document atomicity.

## 23.3 Exercises

**Beginner:**

1. Create a `tasks` collection with validation for `status` and `priority`.
2. Insert five tasks, then return only `title` and `status` for open tasks.
3. Update priority using `$inc`; remove one tag using `$pull`.
4. Query tasks whose `tags` contain both `backend` and `urgent`.
5. Paginate tasks with stable `createdAt + _id` ordering.

**Intermediate:**

6. Group tasks by `status` and compute their average priority.
7. Join tasks to assignments, then assignments to users.
8. Return one page of tasks and total count using `$facet`.
9. Build a dashboard containing total, open, done, and most active projects.
10. Create a unique index preventing two active assignments per task.

**Advanced:**

11. Compare three candidate indexes for a project/status/date query with `explain()`.
12. Implement a guarded inventory decrement under concurrency.
13. Implement a transaction that changes task owner and writes an audit event.
14. Retry a transaction only for documented transient conflicts, without repeating external side effects.
15. Design a migration from embedded comments to a separately indexed collection.
16. Discuss how a sharded key changes the cost of the most common task queries.

### Hints / solution sketches

**Exercise 6**

```js
db.tasks.aggregate([
  { $group: { _id: '$status', total: { $sum: 1 }, avgPriority: { $avg: '$priority' } } },
  { $sort: { total: -1 } }
]);
```

**Exercise 8**: `$match`, `$sort`, then `$facet: { items: [$skip,$limit], metadata: [$count] }`. Avoid sorting enormous input without a useful index.

**Exercise 10**:

```js
db.assignments.createIndex(
  { taskId: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);
```

**Exercise 12**: Use `updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` and check `modifiedCount === 1`.

**Exercise 13**: Start a session/transaction, conditionally update the owner, insert the audit document with the same session, throw on failed invariants, commit, then publish external notifications *after* commit using an outbox or idempotent job system.

---

# Chapter 24. Cheatsheets, Glossary, and Official References

## 24.1 CRUD cheatsheet

```js
// Create
db.tasks.insertOne({ title: 'Write tests', status: 'OPEN' });

// Read
db.tasks.find({ status: 'OPEN' }, { title: 1 });

// Update
db.tasks.updateOne({ _id: id }, { $set: { status: 'DONE' } });

// Delete
db.tasks.deleteOne({ _id: id });

// Count
db.tasks.countDocuments({ status: 'OPEN' });

// Sort + limit
db.tasks.find().sort({ createdAt: -1 }).limit(10);
```

## 24.2 Aggregation cheatsheet

```js
[
  { $match: { status: 'DONE' } },
  { $group: { _id: '$projectId', total: { $sum: 1 } } },
  { $sort: { total: -1 } },
  { $limit: 10 }
]
```

**Remember:** `$match` filters, `$group` collapses, `$project` reshapes, `$lookup` joins, `$unwind` expands, and `$facet` branches.

## 24.3 Index cheatsheet

```js
db.tasks.getIndexes();
db.tasks.createIndex({ projectId: 1, createdAt: -1 });
db.tasks.dropIndex('projectId_1_createdAt_-1'); // only if intentional

db.tasks.find({ projectId: id }).sort({ createdAt: -1 })
  .explain('executionStats');
```

Index direction on a single field can often be traversed both ways; on compound sort indexes, combined directions and equality constraints matter.

## 24.4 Definitions

| Term | Definition |
|---|---|
| Collection | Logical group of documents |
| Document | BSON record with fields |
| `_id` | Unique document identifier within a collection |
| ODM | Library mapping code objects to document schemas |
| Aggregation | Pipeline transformations/computations |
| Accumulator | Group/window calculation such as `$sum` |
| Multikey index | Index involving array values |
| Covered query | Query answerable from index alone |
| Replica set | Replicated MongoDB deployment with elections |
| Sharding | Partitioning data across shards |
| Write concern | Acknowledgment/durability expectations for writes |
| Read concern | Visibility/consistency guarantees for reads |
| Transaction | Atomic multi-operation unit of work |
| Idempotency | Repeating a request causes no duplicate logical effect |
| Keyset pagination | Cursor-based pagination by ordered key(s) |

## 24.5 Official documentation and further reading

MongoDB documentation (check exact server-version pages when behavior matters):

- **MongoDB manual:** https://www.mongodb.com/docs/manual/
- **Aggregation pipeline:** https://www.mongodb.com/docs/manual/core/aggregation-pipeline/
- **Aggregation stages:** https://www.mongodb.com/docs/manual/reference/operator/aggregation-pipeline/
- **Aggregation optimization:** https://www.mongodb.com/docs/manual/core/aggregation-pipeline-optimization/
- **`$lookup`:** https://www.mongodb.com/docs/manual/reference/operator/aggregation/lookup/
- **`$facet`:** https://www.mongodb.com/docs/manual/reference/operator/aggregation/facet/
- **Indexes:** https://www.mongodb.com/docs/manual/indexes/
- **Explain results:** https://www.mongodb.com/docs/manual/reference/explain-results/
- **Transactions:** https://www.mongodb.com/docs/manual/core/transactions/
- **Data modeling:** https://www.mongodb.com/docs/manual/data-modeling/
- **Node.js driver:** https://www.mongodb.com/docs/drivers/node/current/
- **Mongoose guide:** https://mongoosejs.com/docs/guide.html
- **Mongoose TypeScript:** https://mongoosejs.com/docs/typescript.html
- **Mongoose transactions:** https://mongoosejs.com/docs/transactions.html

---

## Closing perspective

Advanced MongoDB development is not primarily memorizing operators. It is learning to connect **data models**, **access patterns**, **execution plans**, **consistency guarantees**, and **operational constraints**. If you can explain why a collection is modeled a certain way, why its indexes match its queries, how concurrent writes preserve invariants, and what happens when components fail, you can build dependable MongoDB-backed systems.

**Next practical step:** Implement one task-management API with filtering, aggregation, an assignment join, a concurrency-safe assignment operation, and measured indexes. Write down your index hypotheses before running `explain()` and compare them with what the server actually does.
