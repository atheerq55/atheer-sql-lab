# منهج معمل أثير SQL: مسار شامل من اثنتي عشرة وحدة

**المؤلفة:** أثير محمد عبدالله قاسم | Atheer Mohammed Abdullah Qassim  
**البيئة:** معمل أثير SQL — PostgreSQL 18 داخل المتصفح (PGlite)  
**الفئة المستهدفة:** طلاب مقررات أساسيات قواعد البيانات وتحليل البيانات في التعليم العالي  
**طريقة الاستخدام:** نفّذ كود الإعداد مرة واحدة في بداية الجلسة، ثم ادرس الوحدات بالترتيب: الوحدات 1–6 مسار أساسي، والوحدات 7–12 مسار متقدم. حاول حل كل تمرين قبل فتح الحل.



## طريقة استخدام معمل SQL خطوة بخطوة

1. افتح رابط المعمل مباشرة؛ لا تسجيل ولا حساب ولا اختيار فصل.
2. استكشف الجداول من متصفح المخطط Schema قبل كتابة أي استعلام، وتأكد من أسماء الجداول والأعمدة.
3. اختر وحدة من المنهج حسب مستواك، أو ابدأ من الوحدة الأولى إذا كنت مبتدئًا.
4. نفّذ كود إعداد الجداول التعليمية مرة واحدة في بداية الجلسة إذا طلبته الوحدة.
5. اقرأ الشرح، ثم انسخ المثال المحلول إلى محرر SQL ونفّذه ولاحظ النتيجة.
6. عدّل شرطًا أو عمودًا في المثال ونفّذه مرة أخرى لتتأكد أنك فهمت الفكرة.
7. حل التمرين الأساسي ثم تمرين التحدي قبل فتح التلميح أو الحل.
8. إذا ظهر خطأ، راجع اسم الجدول والعمود والفواصل والأقواس، وصحح خطوة واحدة ثم أعد التنفيذ.
9. صدّر نتيجة الاستعلام CSV عند الحاجة، واستخدم «استعادة البيانات الأصلية» للعودة إلى بيانات البداية إذا غيّرت الجداول.
10. انتقل للوحدة التالية بعد اجتياز سؤال التقويم، أو اختر تحديًا من بنك التحديات للتدريب الإضافي.

## خريطة مهارات SQL/PostgreSQL الشاملة

| التصنيف | المهارات | المستوى | الوحدة |
|---|---|---|---|
| الاستعلام والاسترجاع | `SELECT`، الأسماء المستعارة، `DISTINCT`، `WHERE`، المقارنات، `AND/OR/NOT`، `IN`، `BETWEEN`، `LIKE/ILIKE`، `IS NULL`، `ORDER BY`، `LIMIT/OFFSET` | مبتدئ | 1، 7 |
| الدوال العددية والنصية والتاريخية | `UPPER/LOWER`، `LENGTH`، `TRIM`، `SUBSTRING`، `CONCAT`، `ROUND`، `ABS`، `CEIL/FLOOR`، `MOD`، `EXTRACT`، `DATE_TRUNC`، `AGE`، حسابات التواريخ والفترات `INTERVAL` | متوسط | 6، 7 |
| التحويل والشروط والقيم الفارغة | `CASE WHEN`، `CAST` وعامل `::`، `COALESCE`، `NULLIF`، منطق `NULL` ثلاثي القيم | متوسط | 7 |
| التجميع والتلخيص | `COUNT/SUM/AVG/MIN/MAX`، `GROUP BY`، `HAVING`، `FILTER`، `STRING_AGG`، `ARRAY_AGG`، `ROLLUP/CUBE/GROUPING SETS` | مبتدئ–متقدم | 2، 9 |
| الربط بين الجداول | `INNER/LEFT/RIGHT/FULL/CROSS JOIN`، الربط الذاتي، الربط متعدد الجداول، تجنب تكرار الصفوف، `USING/NATURAL` بحذر | مبتدئ–متوسط | 3، 8، 10 |
| الاستعلامات الفرعية وCTE | قيمة مفردة، `IN/EXISTS/ANY/ALL`، استعلام مترابط، جدول مشتق، `WITH`، CTE تكراري، `MATERIALIZED` | متوسط–متقدم | 4، 8 |
| عمليات المجموعات | `UNION/UNION ALL`، `INTERSECT`، `EXCEPT`، توافق الأعمدة والأنواع، إزالة التكرار | متوسط | 8 |
| التحليل المتقدم | دوال النوافذ `ROW_NUMBER/RANK/DENSE_RANK`، `LAG/LEAD`، `FIRST_VALUE/LAST_VALUE`، `NTILE`، المجاميع الجارية، إطارات النوافذ، النسب والمقارنات الزمنية | متقدم | 6، 9 |
| تصميم قواعد البيانات | الكيانات والعلاقات، ERD، المفاتيح الأساسية والخارجية والمركبة، التطبيع 1NF–3NF وBCNF، سلامة المرجعية، أنواع البيانات | متوسط–متقدم | 5، 10 |
| DDL | `CREATE/ALTER/DROP TABLE`، الأعمدة والقيود، `DEFAULT`، التسلسلات و`GENERATED ... AS IDENTITY`، المخططات Schemas | متوسط | 5، 10، 12 |
| DML | `INSERT`، `INSERT ... SELECT`، `UPDATE ... FROM`، `DELETE ... USING`، `RETURNING`، `ON CONFLICT` ‏(Upsert)، `MERGE` | مبتدئ–متقدم | 5، 11 |
| العروض والكائنات | `VIEW`، `MATERIALIZED VIEW`، تحديث العروض المادية، الدوال، الإجراءات، المشغلات Triggers | متقدم | 11، 12 |
| الأداء والفهارس | B-tree وHash وGIN وGiST، فهرس مركب وجزئي وتعبيري، `EXPLAIN/EXPLAIN ANALYZE`، خطط التنفيذ، `ANALYZE/VACUUM`، اختيار الفهرس | متقدم | 11 |
| المعاملات والتزامن | `BEGIN/COMMIT/ROLLBACK`، `SAVEPOINT`، خصائص ACID، مستويات العزل، الأقفال، منع التحديثات الجزئية | متقدم | 11 |
| البيانات شبه المهيكلة | `JSON/JSONB`، عوامل `->` و`->>` و`@>`، `jsonb_build_object`، المصفوفات و`ANY` و`unnest` | متقدم | 12 |
| البرمجة داخل القاعدة | PL/pgSQL، دوال SQL، المعلمات، `RETURNS TABLE`، الإجراءات `CALL`، المشغلات ودوالها | متقدم | 12 |
| الأمان والصلاحيات | الأدوار Roles، `GRANT/REVOKE`، صلاحيات الجداول والأعمدة، Row Level Security، مبادئ الحد الأدنى من الصلاحيات | متقدم | 12 |
| النسخ والتصدير والتكامل | تصدير CSV، `COPY`، الاستيراد، النسخ الاحتياطي والاستعادة، نقل النتائج إلى Python وأدوات التحليل | متوسط–متقدم | 6، 12 |

> **حدود بيئة المتصفح:** يعمل المعمل بمحرك PostgreSQL داخل متصفح الطالب عبر PGlite، وبياناته محلية. معظم مهارات الاستعلام والتصميم والتحليل تعمل كما في PostgreSQL، لكن إدارة المستخدمين والصلاحيات وRLS و`COPY` من ملفات الخادم والنسخ الاحتياطي على مستوى الخادم واتصالات الشبكة لا تمثل بيئة إنتاج متعددة المستخدمين؛ تُدرّس هنا مفاهيميًا وبأمثلة آمنة، وتُطبق فعليًا على خادم PostgreSQL مُدار بصلاحيات مناسبة.

> **ملاحظة عن جداول البداية:** يحتوي المعمل على سبعة جداول بداية هي `cities` و`users` و`photos` و`comments` و`likes` و`classes` و`students`. قبل كتابة استعلام عليها، استكشف مخططها من متصفح المخطط (Schema) في المعمل أو بالاستعلام التالي، ولا تفترض أسماء أعمدة لم تتحقق منها:
>
> ```sql
> SELECT table_name, column_name, data_type
> FROM information_schema.columns
> WHERE table_schema = 'public'
> ORDER BY table_name, ordinal_position;
> ```
>
> أما أمثلة هذا المنهج وتمارينه فتستخدم جداول تعليمية صريحة تبدأ أسماؤها بـ `edu_`، حتى تكون النتائج متوقعة وقابلة للتقويم.

## كود الإعداد: الجداول التعليمية

نفّذ هذا الكود مرة واحدة. إذا أعدت تعيين قاعدة البيانات بزر **«استعادة البيانات الأصلية»** فأعد تنفيذه من جديد.

```sql
DROP TABLE IF EXISTS edu_enrollments, edu_sales, edu_students, edu_courses, edu_cities CASCADE;

CREATE TABLE edu_cities (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE edu_students (
    id            INTEGER PRIMARY KEY,
    full_name     TEXT NOT NULL,
    city_id       INTEGER NOT NULL REFERENCES edu_cities(id),
    level         INTEGER NOT NULL CHECK (level BETWEEN 1 AND 8),
    enrolled_year INTEGER NOT NULL
);

CREATE TABLE edu_courses (
    id      INTEGER PRIMARY KEY,
    title   TEXT NOT NULL UNIQUE,
    credits INTEGER NOT NULL CHECK (credits > 0)
);

CREATE TABLE edu_enrollments (
    student_id INTEGER NOT NULL REFERENCES edu_students(id),
    course_id  INTEGER NOT NULL REFERENCES edu_courses(id),
    grade      NUMERIC(5,2) CHECK (grade BETWEEN 0 AND 100),
    PRIMARY KEY (student_id, course_id)
);

CREATE TABLE edu_sales (
    id         INTEGER PRIMARY KEY,
    sale_date  DATE NOT NULL,
    product    TEXT NOT NULL,
    category   TEXT NOT NULL,
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0)
);

INSERT INTO edu_cities (id, name) VALUES
    (1, 'الرياض'), (2, 'جدة'), (3, 'الدمام'), (4, 'أبها');

INSERT INTO edu_students (id, full_name, city_id, level, enrolled_year) VALUES
    (1, 'سارة العتيبي', 1, 3, 2024),
    (2, 'محمد الشمري', 1, 5, 2023),
    (3, 'نورة القحطاني', 2, 3, 2024),
    (4, 'خالد الدوسري', 3, 7, 2022),
    (5, 'ريم الحربي', 2, 1, 2025),
    (6, 'عبدالله المطيري', 4, 5, 2023),
    (7, 'هند الزهراني', 1, 7, 2022),
    (8, 'فيصل الغامدي', 3, 1, 2025);

INSERT INTO edu_courses (id, title, credits) VALUES
    (1, 'قواعد البيانات', 3),
    (2, 'تحليل البيانات', 3),
    (3, 'البرمجة بلغة Python', 4),
    (4, 'الإحصاء التطبيقي', 2);

INSERT INTO edu_enrollments (student_id, course_id, grade) VALUES
    (1, 1, 92), (1, 2, 88),
    (2, 1, 76), (2, 3, 81),
    (3, 1, 95), (3, 4, 90),
    (4, 2, 67), (4, 3, 74),
    (5, 3, 98),
    (6, 1, 83), (6, 2, 79),
    (7, 2, 94), (7, 4, 91),
    (8, 3, 59);

INSERT INTO edu_sales (id, sale_date, product, category, quantity, unit_price) VALUES
    (1, DATE '2026-01-05', 'حاسوب محمول', 'إلكترونيات', 2, 3200),
    (2, DATE '2026-01-12', 'سماعات', 'إلكترونيات', 10, 250),
    (3, DATE '2026-02-03', 'كرسي مكتب', 'أثاث', 4, 650),
    (4, DATE '2026-02-18', 'حاسوب محمول', 'إلكترونيات', 1, 3200),
    (5, DATE '2026-03-02', 'مكتب', 'أثاث', 3, 900),
    (6, DATE '2026-03-15', 'سماعات', 'إلكترونيات', 6, 250),
    (7, DATE '2026-03-20', 'مصباح', 'أثاث', 12, 120);
```

---

## الوحدة 1: الاسترجاع والتصفية والترتيب — SELECT وWHERE وORDER BY

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يكتب استعلام `SELECT` يختار أعمدة محددة من جدول واحد دون أخطاء صياغية.
2. يصفّي الصفوف بشروط مقارنة وربط منطقي (`AND` و`OR`) وباستخدام `IN` و`BETWEEN`.
3. يرتب النتائج تصاعديًا وتنازليًا ويحدد عدد الصفوف المعروضة بـ `LIMIT`.

### شرح موجز
- `SELECT` تحدد الأعمدة، و`FROM` تحدد الجدول، و`WHERE` تصفّي الصفوف قبل عرضها.
- النصوص توضع بين علامتي اقتباس مفردتين، مثل `'الرياض'`، والمقارنة بالمساواة تكون بـ `=` لا `==`.
- `ORDER BY` تأتي بعد `WHERE`، و`DESC` تعني تنازليًا، و`LIMIT n` تعرض أول `n` صفوف بعد الترتيب.
- ترتيب تنفيذ الاستعلام منطقيًا: `FROM` ثم `WHERE` ثم `SELECT` ثم `ORDER BY` ثم `LIMIT`.

### مثال محلول
اعرض أسماء طلاب المستوى 3 فأعلى ممن التحقوا عام 2024، مرتبة بحسب المستوى تنازليًا ثم الاسم:

```sql
SELECT full_name, level, enrolled_year
FROM edu_students
WHERE level >= 3
  AND enrolled_year = 2024
ORDER BY level DESC, full_name ASC;
```

**النتيجة المتوقعة:** سارة العتيبي ونورة القحطاني، وكلتاهما في المستوى 3.

### تمرين 1
اعرض أسماء الطلاب ومستوياتهم لمن هم في المستوى 1 أو 7، مرتبة بحسب المستوى تصاعديًا.

**تلميح:** استخدم `IN (1, 7)` بدل تكرار شرط المساواة.

<details>
<summary>الحل</summary>

```sql
SELECT full_name, level
FROM edu_students
WHERE level IN (1, 7)
ORDER BY level ASC, full_name ASC;
```

</details>

### تمرين 2
اعرض أحدث ثلاثة منتجات مبيعة من حيث تاريخ البيع، مع التاريخ والمنتج والكمية.

**تلميح:** رتّب بـ `sale_date DESC` ثم حدّد العدد بـ `LIMIT`.

<details>
<summary>الحل</summary>

```sql
SELECT sale_date, product, quantity
FROM edu_sales
ORDER BY sale_date DESC
LIMIT 3;
```

</details>

### سؤال تقويم
ما الفرق بين دور `WHERE` ودور `LIMIT` في الاستعلام؟

<details>
<summary>الإجابة</summary>

`WHERE` تصفّي الصفوف بحسب شرط على قيمها، فتستبعد ما لا يحقق الشرط. أما `LIMIT` فلا تصفّي بحسب قيمة، بل تقصّ عدد الصفوف المعروضة بعد الترتيب إلى العدد المحدد.

</details>

---

## الوحدة 2: التجميع — الدوال التجميعية وGROUP BY وHAVING

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يحسب العدد والمجموع والمتوسط والأعلى والأدنى باستخدام `COUNT` و`SUM` و`AVG` و`MAX` و`MIN`.
2. يجمّع الصفوف بحسب عمود أو أكثر باستخدام `GROUP BY` ويعرض مؤشرًا لكل مجموعة.
3. يصفّي المجموعات بعد التجميع باستخدام `HAVING` ويميزها عن `WHERE`.

### شرح موجز
- الدوال التجميعية تلخص مجموعة صفوف في قيمة واحدة، مثل متوسط الدرجات.
- `GROUP BY` تقسم الصفوف إلى مجموعات، ويُحسب المؤشر لكل مجموعة على حدة.
- كل عمود في `SELECT` خارج دالة تجميعية يجب أن يظهر في `GROUP BY`، باستثناء أعمدة تعتمد وظيفيًا على مفتاح أساسي مجمّع به في PostgreSQL.
- `WHERE` تصفّي الصفوف قبل التجميع، و`HAVING` تصفّي المجموعات بعد التجميع؛ لذلك لا يصح استخدام دالة تجميعية داخل `WHERE`.
- الإيراد في جدول المبيعات يُحسب بضرب `quantity * unit_price`.

### مثال محلول
احسب عدد الطلاب ومتوسط مستواهم في كل مدينة، مع عرض المدينة برقمها:

```sql
SELECT city_id,
       COUNT(*) AS students_count,
       ROUND(AVG(level), 2) AS avg_level
FROM edu_students
GROUP BY city_id
ORDER BY students_count DESC, city_id ASC;
```

**النتيجة المتوقعة:** 4 صفوف؛ أولها المدينة 1 بعدد 3 طلاب ومتوسط مستوى 5.00، ثم المدينتان 2 و3 بطالبين لكل منهما.

### تمرين 1
احسب إجمالي إيرادات كل فئة منتجات في `edu_sales`، مرتبًا من الأعلى إيرادًا.

**تلميح:** الإيراد لكل صف هو `quantity * unit_price`، ثم اجمعه بـ `SUM` وجمّع بحسب `category`.

<details>
<summary>الحل</summary>

```sql
SELECT category,
       SUM(quantity * unit_price) AS total_revenue
FROM edu_sales
GROUP BY category
ORDER BY total_revenue DESC;
```

</details>

### تمرين 2
اعرض المقررات التي لا يقل متوسط درجات طلابها عن 85، مع عدد المسجلين والمتوسط، باستخدام جدول `edu_enrollments` وحده وعرض رقم المقرر.

**تلميح:** الشرط على المتوسط يكون في `HAVING` لأنه يُحسب بعد التجميع.

<details>
<summary>الحل</summary>

```sql
SELECT course_id,
       COUNT(*) AS enrolled_count,
       ROUND(AVG(grade), 2) AS avg_grade
FROM edu_enrollments
GROUP BY course_id
HAVING AVG(grade) >= 85
ORDER BY avg_grade DESC;
```

</details>

### سؤال تقويم
لماذا يفشل الاستعلام التالي؟

```sql
SELECT category, SUM(quantity * unit_price) AS revenue
FROM edu_sales
WHERE SUM(quantity * unit_price) > 5000
GROUP BY category;
```

<details>
<summary>الإجابة</summary>

لأن `WHERE` تُنفذ قبل التجميع، فلا توجد قيمة `SUM` بعد عند تصفية الصفوف. الشرط على نتيجة التجميع يُكتب في `HAVING` بعد `GROUP BY`.

</details>

---

## الوحدة 3: الربط بين الجداول — JOIN

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يربط جدولين بمفتاح أساسي ومفتاح خارجي باستخدام `INNER JOIN` وشرط `ON`.
2. يستخدم أسماء مستعارة للجداول والأعمدة لتوضيح الاستعلام وتجنب غموض الأسماء.
3. يربط ثلاثة جداول في استعلام واحد ويستخدم `LEFT JOIN` لإظهار الصفوف التي لا يقابلها تطابق.

### شرح موجز
- الجداول العلائقية تخزن كل كيان في جدول مستقل، ويُربط الطالب بمدينته عبر `city_id` الذي يشير إلى `edu_cities.id`.
- `INNER JOIN` يعرض الصفوف المتطابقة فقط، و`LEFT JOIN` يعرض كل صفوف الجدول الأيسر حتى لو لم يوجد تطابق، وتظهر قيم الجانب الآخر `NULL`.
- عند تشابه أسماء الأعمدة بين الجداول، حدّد الجدول قبل العمود مثل `s.id` و`c.id`.

### مثال محلول
اعرض اسم كل طالب واسم مدينته ومستواه، مرتبًا بحسب المدينة ثم الاسم:

```sql
SELECT s.full_name, c.name AS city_name, s.level
FROM edu_students AS s
INNER JOIN edu_cities AS c
    ON c.id = s.city_id
ORDER BY c.name ASC, s.full_name ASC;
```

**النتيجة المتوقعة:** 8 صفوف (طالب لكل صف)، تبدأ بعبدالله المطيري من أبها وتنتهي بنورة القحطاني من جدة بحسب ترتيب المدينة ثم الاسم.

### تمرين 1
اعرض اسم الطالب واسم المقرر ودرجته لكل تسجيل، مرتبًا بحسب اسم الطالب ثم اسم المقرر. ستحتاج إلى ربط ثلاثة جداول.

**تلميح:** ابدأ من `edu_enrollments` واربطه بـ `edu_students` عبر `student_id` وبـ `edu_courses` عبر `course_id`.

<details>
<summary>الحل</summary>

```sql
SELECT s.full_name, co.title AS course_title, e.grade
FROM edu_enrollments AS e
INNER JOIN edu_students AS s
    ON s.id = e.student_id
INNER JOIN edu_courses AS co
    ON co.id = e.course_id
ORDER BY s.full_name ASC, co.title ASC;
```

</details>

### تمرين 2
اعرض كل المدن وعدد الطلاب في كل مدينة، بما فيها مدينة لا طلاب فيها إن وجدت، مرتبًا بحسب العدد تنازليًا.

**تلميح:** استخدم `LEFT JOIN` من المدن إلى الطلاب، وعدّ `s.id` لا `*` حتى تُحسب المدينة الخالية صفرًا.

<details>
<summary>الحل</summary>

```sql
SELECT c.name AS city_name,
       COUNT(s.id) AS students_count
FROM edu_cities AS c
LEFT JOIN edu_students AS s
    ON s.city_id = c.id
GROUP BY c.id, c.name
ORDER BY students_count DESC, c.name ASC;
```

</details>

### سؤال تقويم
متى تختار `LEFT JOIN` بدل `INNER JOIN`؟

<details>
<summary>الإجابة</summary>

عندما تريد الاحتفاظ بكل صفوف الجدول الأيسر حتى التي لا يقابلها صف في الجدول الآخر، مثل عرض كل المدن بما فيها مدينة بلا طلاب. أما `INNER JOIN` فيعرض المتطابق فقط.

</details>

---

## الوحدة 4: الاستعلامات الفرعية وCTE

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يكتب استعلامًا فرعيًا يعيد قيمة واحدة ويستخدمه في شرط مقارنة.
2. يكتب استعلامًا فرعيًا يعيد قائمة قيم ويستخدمه مع `IN`.
3. يعيد صياغة استعلام متعدد الخطوات باستخدام `WITH` ‏(CTE) ويقرأه خطوة خطوة.

### شرح موجز
- الاستعلام الفرعي استعلام داخل استعلام آخر، ويوضع بين قوسين.
- إذا أعاد قيمة واحدة أمكنت مقارنته بـ `>` أو `=`، وإذا أعاد عمودًا من قيم استُخدم مع `IN`.
- `CTE` تسمّي نتيجة وسيطة بـ `WITH اسم AS (...)` ثم تستخدمها كجدول مؤقت، وهي أوضح عندما تتعدد الخطوات.

### مثال محلول
اعرض الطلاب الذين تجاوزت إحدى درجاتهم متوسط درجات جميع التسجيلات، دون تكرار الاسم:

```sql
SELECT DISTINCT s.full_name
FROM edu_students AS s
INNER JOIN edu_enrollments AS e
    ON e.student_id = s.id
WHERE e.grade > (SELECT AVG(grade) FROM edu_enrollments)
ORDER BY s.full_name ASC;
```

**النتيجة المتوقعة:** 4 أسماء دون تكرار: ريم الحربي، سارة العتيبي، نورة القحطاني، هند الزهراني.

### تمرين 1
اعرض أسماء المقررات التي سجّل فيها طالب واحد على الأقل من مدينة الرياض، باستخدام استعلام فرعي مع `IN` ودون تكرار.

**تلميح:** الاستعلام الفرعي يجمع أرقام مقررات طلاب الرياض عبر ربط التسجيلات بالطلاب والمدن، ثم يطابقها الاستعلام الخارجي مع `edu_courses`.

<details>
<summary>الحل</summary>

```sql
SELECT DISTINCT co.title
FROM edu_courses AS co
WHERE co.id IN (
    SELECT e.course_id
    FROM edu_enrollments AS e
    INNER JOIN edu_students AS s ON s.id = e.student_id
    INNER JOIN edu_cities AS c ON c.id = s.city_id
    WHERE c.name = 'الرياض'
)
ORDER BY co.title ASC;
```

</details>

### تمرين 2
باستخدام `CTE`، احسب متوسط درجات كل طالب، ثم اعرض من لا يقل متوسطه عن 90 مع متوسطه مرتبًا تنازليًا.

**تلميح:** الخطوة الأولى داخل `WITH` تجمّع بحسب الطالب، والخطوة الثانية تصفّي النتيجة وترتبها.

<details>
<summary>الحل</summary>

```sql
WITH student_avg AS (
    SELECT s.full_name,
           AVG(e.grade) AS avg_grade
    FROM edu_students AS s
    INNER JOIN edu_enrollments AS e
        ON e.student_id = s.id
    GROUP BY s.id, s.full_name
)
SELECT full_name, ROUND(avg_grade, 2) AS avg_grade
FROM student_avg
WHERE avg_grade >= 90
ORDER BY avg_grade DESC;
```

</details>

### سؤال تقويم
ما ميزة `CTE` على الاستعلام الفرعي المتداخل في الاستعلامات الطويلة؟

<details>
<summary>الإجابة</summary>

تسمّي كل خطوة وسيطة وتفصلها عن الخطوة التالية، فيُقرأ الاستعلام بتسلسل منطقي من الأعلى إلى الأسفل ويسهل اختبار كل خطوة وتصحيحها على حدة، بدل تتبع أقواس متداخلة.

</details>

---

## الوحدة 5: إنشاء الجداول والقيود وتعديل البيانات — DDL وDML

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. ينشئ جدولًا بأنواع بيانات مناسبة ومفتاح أساسي.
2. يطبق قيود `NOT NULL` و`UNIQUE` و`CHECK` والمفتاح الخارجي ويشرح أثر كل قيد.
3. يدخل صفوفًا ويعدّلها ويحذفها بـ `INSERT` و`UPDATE` و`DELETE` مع شرط `WHERE` آمن.

### شرح موجز
- `CREATE TABLE` تنشئ بنية الجدول، وكل عمود له اسم ونوع مثل `INTEGER` و`TEXT` و`DATE` و`NUMERIC`.
- القيود تحمي سلامة البيانات: المفتاح الأساسي يعرّف الصف، و`NOT NULL` يمنع الفراغ، و`UNIQUE` يمنع التكرار، و`CHECK` يفرض شرطًا على القيمة، والمفتاح الخارجي يربط بجدول آخر.
- `UPDATE` و`DELETE` دون `WHERE` يؤثران في كل الصفوف؛ اكتب الشرط دائمًا وتأكد منه باستعلام `SELECT` مماثل قبل التنفيذ.

### مثال محلول
أنشئ جدولًا لمشاريع الطلاب مرتبطًا بجدول الطلاب، وأدخل مشروعين، ثم حدّث حالة أحدهما:

```sql
DROP TABLE IF EXISTS edu_projects;
CREATE TABLE edu_projects (
    id         INTEGER PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES edu_students(id),
    title      TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'قيد التنفيذ'
               CHECK (status IN ('قيد التنفيذ', 'مكتمل', 'متوقف')),
    due_date   DATE
);

INSERT INTO edu_projects (id, student_id, title, due_date) VALUES
    (1, 1, 'تحليل مبيعات متجر', DATE '2026-05-01'),
    (2, 3, 'لوحة مؤشرات جامعية', DATE '2026-05-15');

UPDATE edu_projects
SET status = 'مكتمل'
WHERE id = 1;

SELECT p.title, s.full_name, p.status, p.due_date
FROM edu_projects AS p
INNER JOIN edu_students AS s
    ON s.id = p.student_id
ORDER BY p.id ASC;
```

### تمرين 1
أنشئ جدول `edu_books` بأعمدة: رقم، عنوان لا يقبل الفراغ، مؤلف، سنة نشر بين 1900 و2100، وعدد نسخ لا يقل عن صفر. ثم أدخل كتابين.

**تلميح:** استخدم `CHECK` لشرط السنة وعدد النسخ، و`NOT NULL` للعنوان.

<details>
<summary>الحل</summary>

```sql
DROP TABLE IF EXISTS edu_books;
CREATE TABLE edu_books (
    id           INTEGER PRIMARY KEY,
    title        TEXT NOT NULL,
    author       TEXT,
    publish_year INTEGER CHECK (publish_year BETWEEN 1900 AND 2100),
    copies       INTEGER NOT NULL DEFAULT 1 CHECK (copies >= 0)
);

INSERT INTO edu_books (id, title, author, publish_year, copies) VALUES
    (1, 'مدخل إلى قواعد البيانات', 'أثير محمد عبدالله قاسم', 2026, 5),
    (2, 'تحليل البيانات بلغة Python', 'أثير محمد عبدالله قاسم', 2026, 3);
```

</details>

### تمرين 2
في جدول `edu_projects` من المثال المحلول: احذف المشاريع المتوقفة فقط، ثم اعرض المشاريع المتبقية. وقبل الحذف، اكتب استعلام `SELECT` يعرض ما سيُحذف.

**تلميح:** الشرط نفسه في `SELECT` ثم في `DELETE`: `status = 'متوقف'`.

<details>
<summary>الحل</summary>

```sql
SELECT *
FROM edu_projects
WHERE status = 'متوقف';

DELETE FROM edu_projects
WHERE status = 'متوقف';

SELECT *
FROM edu_projects
ORDER BY id ASC;
```

</details>

### سؤال تقويم
لماذا يُعد تنفيذ `DELETE FROM edu_projects;` دون شرط خطأً خطيرًا، وكيف تحمي نفسك منه؟

<details>
<summary>الإجابة</summary>

لأنه يحذف كل صفوف الجدول لا صفًا محددًا. الحماية: كتابة شرط `WHERE` دقيق، والتحقق قبله باستعلام `SELECT` بالشرط نفسه لمعاينة الصفوف المستهدفة.

</details>

---

## الوحدة 6: مشروع تحليلي وتصدير CSV

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يحوّل سؤالًا تحليليًا إلى استعلام يجمع الربط والتجميع والتصفية والترتيب.
2. يحسب مؤشرات مشتقة مثل الإيراد ومتوسط قيمة العملية ونسبة المساهمة.
3. يصدّر نتيجة الاستعلام إلى ملف CSV من المعمل ويتحقق من سلامة الملف المصدّر.

### شرح موجز
- المشروع التحليلي يبدأ بسؤال واضح، ثم تحديد الجداول والأعمدة، ثم بناء الاستعلام خطوة خطوة والتحقق من النتيجة قبل التصدير.
- `DATE_TRUNC('month', sale_date)` يجمع التواريخ في بداية شهرها لتحليل الاتجاه الشهري.
- للتصدير: نفّذ الاستعلام في المعمل، ثم استخدم زر تصدير CSV في تبويب النتيجة، وافتح الملف للتأكد من العناوين وعدد الصفوف وترميز النص العربي.

### مثال محلول
**السؤال:** ما إيراد كل شهر وعدد عملياته ومتوسط قيمة العملية؟

```sql
SELECT DATE_TRUNC('month', sale_date)::date AS month,
       COUNT(*) AS orders_count,
       SUM(quantity * unit_price) AS revenue,
       ROUND(AVG(quantity * unit_price), 2) AS avg_order_value
FROM edu_sales
GROUP BY DATE_TRUNC('month', sale_date)
ORDER BY month ASC;
```

**النتيجة المتوقعة:** 3 صفوف: يناير إيراده 8900.00، وفبراير 5800.00، ومارس 5640.00.

### تمرين 1
**السؤال:** ما نسبة مساهمة كل فئة منتجات في إجمالي الإيرادات؟ اعرض الفئة وإيرادها ونسبتها المئوية مرتبة تنازليًا، باستخدام `CTE`.

**تلميح:** احسب إيراد كل فئة في خطوة، والإجمالي العام في خطوة ثانية أو باستعلام فرعي، ثم اقسم واضرب في 100.

<details>
<summary>الحل</summary>

```sql
WITH category_revenue AS (
    SELECT category,
           SUM(quantity * unit_price) AS revenue
    FROM edu_sales
    GROUP BY category
)
SELECT category,
       revenue,
       ROUND(100.0 * revenue / (SELECT SUM(revenue) FROM category_revenue), 2)
           AS revenue_share_pct
FROM category_revenue
ORDER BY revenue DESC;
```

</details>

### تمرين 2
**السؤال:** من أفضل ثلاثة طلاب من حيث متوسط الدرجات، وما مدنهم وعدد مقرراتهم؟ ثم صدّر النتيجة إلى CSV.

**تلميح:** اربط الطلاب بالتسجيلات والمدن، وجمّع بحسب الطالب، ورتّب بالمتوسط تنازليًا مع `LIMIT 3`. بعد ظهور النتيجة صدّرها من زر CSV في المعمل.

<details>
<summary>الحل</summary>

```sql
SELECT s.full_name,
       c.name AS city_name,
       COUNT(e.course_id) AS courses_count,
       ROUND(AVG(e.grade), 2) AS avg_grade
FROM edu_students AS s
INNER JOIN edu_cities AS c
    ON c.id = s.city_id
INNER JOIN edu_enrollments AS e
    ON e.student_id = s.id
GROUP BY s.id, s.full_name, c.name
ORDER BY avg_grade DESC, s.full_name ASC
LIMIT 3;
```

</details>

### سؤال تقويم
قبل تصدير نتيجة تحليلية إلى CSV ومشاركتها، ما ثلاثة فحوص تجريها على النتيجة؟

<details>
<summary>الإجابة</summary>

1. مطابقة عدد الصفوف والأعمدة لما هو متوقع من السؤال التحليلي.
2. التحقق من عينة من القيم يدويًا أو باستعلام مستقل، مثل مقارنة مجموع الإيرادات بالإجمالي العام.
3. التأكد من عدم احتواء الملف على بيانات شخصية أو حساسة، ومن سلامة ترميز النص العربي عند فتح الملف.

</details>


---

# المسار المتقدم: الوحدات 7–12

## الوحدة 7: دوال النصوص والأرقام والتواريخ وCASE وCAST وCOALESCE

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يعالج النصوص والأرقام بدوال PostgreSQL ويختار الدالة المناسبة للمهمة.
2. يستخرج أجزاء التاريخ ويحسب الفروق والفترات باستخدام `EXTRACT` و`DATE_TRUNC` و`INTERVAL`.
3. يبني أعمدة مشروطة بـ `CASE`، ويحوّل الأنواع بـ `CAST`، ويعالج `NULL` بـ `COALESCE` و`NULLIF`.

### شرح موجز
- نصوص: `UPPER/LOWER` لحالة الأحرف، `LENGTH` للطول، `TRIM` لإزالة المسافات الطرفية، `SUBSTRING` لجزء من النص، `POSITION` للموضع، `REPLACE` للاستبدال، `CONCAT` أو عامل `||` للدمج، و`LIKE/ILIKE` للأنماط (`%` أي عدد من الأحرف، `_` حرف واحد).
- أرقام: `ROUND(x, n)` للتقريب، `ABS` للقيمة المطلقة، `CEIL/FLOOR` للتقريب لأعلى/أسفل، `MOD(a,b)` لباقي القسمة، و`POWER/SQRT` للأس والجذر. انتبه: قسمة عددين صحيحين في PostgreSQL تعطي عددًا صحيحًا؛ استخدم `100.0 *` أو `::numeric` للنسب.
- تواريخ: `CURRENT_DATE` و`NOW()`، و`EXTRACT(YEAR FROM d)`، و`DATE_TRUNC('month', d)`، وطرح تاريخين يعطي عدد الأيام، و`d + INTERVAL '7 days'` يضيف فترة، و`AGE(d1, d2)` يعطي فرقًا بصيغة سنوات وأشهر وأيام، و`TO_CHAR(d, 'YYYY-MM')` للتنسيق.
- `CASE WHEN شرط THEN قيمة ELSE قيمة END` يبني تصنيفات داخل الاستعلام، و`CAST(x AS نوع)` أو `x::نوع` يحوّل الأنواع، و`COALESCE(a, b)` يعيد أول قيمة غير فارغة، و`NULLIF(a, b)` يعيد `NULL` عند التساوي ويحمي من القسمة على صفر.
- أي عملية حسابية أو مقارنة مع `NULL` تعطي `NULL` غالبًا؛ لذلك عالج الفراغ صراحة قبل الحساب.

### مثال محلول
صنّف كل طالب بحسب معدله العام، واعرض اسمه وعدد مقرراته، مع معالجة غياب الدرجات. ملاحظة: `UPPER` تحوّل الحروف اللاتينية إلى كبيرة، ولا أثر لها على الحروف العربية فتبقى الأسماء كما هي:

```sql
SELECT UPPER(s.full_name) AS student_name,
       COUNT(e.course_id) AS courses_count,
       ROUND(COALESCE(AVG(e.grade), 0), 2) AS avg_grade,
       CASE
           WHEN AVG(e.grade) >= 90 THEN 'ممتاز'
           WHEN AVG(e.grade) >= 80 THEN 'جيد جدًا'
           WHEN AVG(e.grade) >= 70 THEN 'جيد'
           WHEN AVG(e.grade) IS NULL THEN 'لا درجات بعد'
           ELSE 'يحتاج دعمًا'
       END AS performance
FROM edu_students AS s
LEFT JOIN edu_enrollments AS e
    ON e.student_id = s.id
GROUP BY s.id, s.full_name
ORDER BY avg_grade DESC, student_name ASC;
```

ومثال تاريخي: إيراد كل شهر بصيغة نصية مرتبة زمنيًا:

```sql
SELECT TO_CHAR(DATE_TRUNC('month', sale_date), 'YYYY-MM') AS month,
       EXTRACT(YEAR FROM sale_date)::int AS sale_year,
       SUM(quantity * unit_price) AS revenue
FROM edu_sales
GROUP BY DATE_TRUNC('month', sale_date), EXTRACT(YEAR FROM sale_date)
ORDER BY month ASC;
```

### تمرين 1
اعرض منتجات `edu_sales` التي يحتوي اسمها على كلمة «حاسوب» دون حساسية لحالة الأحرف، مع طول اسم المنتج وقيمة العملية مقربة لعدد صحيح.

**تلميح:** استخدم `ILIKE '%حاسوب%'` و`LENGTH(product)` و`ROUND(quantity * unit_price)`.

<details>
<summary>الحل</summary>

```sql
SELECT product,
       LENGTH(product) AS name_length,
       sale_date,
       ROUND(quantity * unit_price) AS order_value
FROM edu_sales
WHERE product ILIKE '%حاسوب%'
ORDER BY sale_date ASC;
```

</details>

### تمرين 2
لكل عملية بيع، اعرض التاريخ والمنتج وعدد الأيام المنقضية منذ بداية عام 2026، وتصنيف الكمية: «كبيرة» إذا كانت 10 فأكثر، و«متوسطة» إذا كانت 4 فأكثر، وإلا «صغيرة».

**تلميح:** طرح تاريخين يعطي الأيام: `sale_date - DATE '2026-01-01'`، والتصنيف بـ `CASE`.

<details>
<summary>الحل</summary>

```sql
SELECT sale_date,
       product,
       quantity,
       sale_date - DATE '2026-01-01' AS days_since_year_start,
       CASE
           WHEN quantity >= 10 THEN 'كبيرة'
           WHEN quantity >= 4 THEN 'متوسطة'
           ELSE 'صغيرة'
       END AS quantity_class
FROM edu_sales
ORDER BY sale_date ASC;
```

</details>

### سؤال تقويم
ما ناتج `SELECT 7 / 2, 7.0 / 2, COALESCE(NULL, 5), NULLIF(3, 3);` ولماذا؟

<details>
<summary>الإجابة</summary>

النتائج: `3` لأن قسمة صحيحين تعطي صحيحًا، و`3.5` لأن أحد الطرفين عشري، و`5` لأن `COALESCE` يتجاوز `NULL`، و`NULL` لأن `NULLIF` يعيد الفراغ عند تساوي القيمتين.

</details>

---

## الوحدة 8: عمليات المجموعات والاستعلامات الفرعية المتقدمة وCTE التكراري

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يجمع نتائج استعلامين أو يقاطعها أو يطرحها بـ `UNION` و`INTERSECT` و`EXCEPT` مع مراعاة توافق الأعمدة.
2. يستخدم `EXISTS` والاستعلامات المترابطة و`ANY/ALL` للإجابة عن أسئلة وجودية ومقارنة.
3. يكتب CTE تكراريًا لتتبع تسلسل هرمي مثل شجرة أقسام أو متطلبات مقررات.

### شرح موجز
- `UNION` يدمج النتائج ويزيل التكرار، و`UNION ALL` يحتفظ بالتكرار وهو أسرع عادة. `INTERSECT` يعيد المشترك، و`EXCEPT` يعيد ما في الأول دون الثاني. يجب تساوي عدد الأعمدة وتوافق أنواعها، وتُؤخذ أسماء الأعمدة من الاستعلام الأول.
- `EXISTS (استعلام فرعي)` يتحقق من وجود صف مطابق ويتوقف عند أول تطابق، وهو مناسب لأسئلة «هل يوجد؟». الاستعلام المترابط يشير إلى عمود من الاستعلام الخارجي فيُقيّم منطقيًا لكل صف.
- `x > ALL (استعلام)` تعني أكبر من كل القيم، و`x > ANY (استعلام)` تعني أكبر من قيمة واحدة على الأقل.
- CTE التكراري له جزآن: عضو بداية (Anchor) ثم عضو تكراري يربط النتيجة السابقة بالجدول، ويفصل بينهما `UNION ALL`، ويجب أن يتوقف عند انتهاء المستويات. أضف عمود مستوى ومسارًا لتتبع العمق ومنع الدورات عند الحاجة.

### مثال محلول
أنشئ جدول أقسام هرميًا صغيرًا واعرض كل قسم ومستواه ومساره من الجذر:

```sql
DROP TABLE IF EXISTS edu_departments CASCADE;
CREATE TABLE edu_departments (
    id        INTEGER PRIMARY KEY,
    name      TEXT NOT NULL,
    parent_id INTEGER REFERENCES edu_departments(id)
);
INSERT INTO edu_departments (id, name, parent_id) VALUES
    (1, 'الجامعة', NULL),
    (2, 'كلية الحاسب', 1),
    (3, 'قسم علوم البيانات', 2),
    (4, 'قسم نظم المعلومات', 2),
    (5, 'وحدة تحليل البيانات', 3);

WITH RECURSIVE dept_tree AS (
    SELECT id, name, parent_id, 1 AS depth, name AS path
    FROM edu_departments
    WHERE parent_id IS NULL
    UNION ALL
    SELECT d.id, d.name, d.parent_id, t.depth + 1, t.path || ' ← ' || d.name
    FROM edu_departments AS d
    INNER JOIN dept_tree AS t
        ON t.id = d.parent_id
)
SELECT depth, name, path
FROM dept_tree
ORDER BY path ASC;
```

**النتيجة المتوقعة:** 5 صفوف؛ أعمقها «وحدة تحليل البيانات» في المستوى 4 ومسارها: الجامعة ← كلية الحاسب ← قسم علوم البيانات ← وحدة تحليل البيانات.

### تمرين 1
اعرض أسماء الطلاب الذين سجّلوا في مقرر «قواعد البيانات» أو مقرر «تحليل البيانات» أو كليهما، مرة واحدة لكل طالب، باستخدام `UNION`.

**تلميح:** اكتب استعلامًا لكل مقرر وادمجهما؛ `UNION` يزيل تكرار من سجّل في المقررين.

<details>
<summary>الحل</summary>

```sql
SELECT s.full_name
FROM edu_students AS s
INNER JOIN edu_enrollments AS e ON e.student_id = s.id
INNER JOIN edu_courses AS co ON co.id = e.course_id
WHERE co.title = 'قواعد البيانات'
UNION
SELECT s.full_name
FROM edu_students AS s
INNER JOIN edu_enrollments AS e ON e.student_id = s.id
INNER JOIN edu_courses AS co ON co.id = e.course_id
WHERE co.title = 'تحليل البيانات'
ORDER BY full_name ASC;
```

</details>

### تمرين 2
اعرض الطلاب الذين لديهم درجة واحدة على الأقل لا تقل عن 95، باستخدام `EXISTS` دون ربط مباشر في الاستعلام الخارجي.

**تلميح:** الاستعلام الفرعي يربط `e.student_id = s.id` ويشترط `e.grade >= 95`.

<details>
<summary>الحل</summary>

```sql
SELECT s.full_name
FROM edu_students AS s
WHERE EXISTS (
    SELECT 1
    FROM edu_enrollments AS e
    WHERE e.student_id = s.id
      AND e.grade >= 95
)
ORDER BY s.full_name ASC;
```

</details>

### سؤال تقويم
ما الفرق العملي بين `UNION` و`UNION ALL`، ومتى يكون اختيار أحدهما خطأً تحليليًا؟

<details>
<summary>الإجابة</summary>

`UNION` يزيل الصفوف المكررة كاملة، و`UNION ALL` يحتفظ بها. استخدام `UNION` عند عدّ أحداث قد يخفي تكرارًا حقيقيًا فينقص العدد، واستخدام `UNION ALL` عند طلب قائمة فريدة يضخّم النتيجة بتكرارات غير مقصودة.

</details>

---

## الوحدة 9: دوال النوافذ والمجاميع الجارية

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يرقّم الصفوف ويرتبها داخل مجموعات بـ `ROW_NUMBER` و`RANK` و`DENSE_RANK` ويفرق بينها عند التعادل.
2. يقارن كل صف بسابقه ولاحقه بـ `LAG` و`LEAD` ويحسب التغيرات الزمنية.
3. يحسب مجاميع ومتوسطات جارية ونسبًا من الإجمالي بإطارات نوافذ صريحة.

### شرح موجز
- دالة النافذة تحسب عبر مجموعة صفوف مرتبطة بالصف الحالي دون دمجها في صف واحد، بعكس `GROUP BY`.
- الصيغة: `الدالة() OVER (PARTITION BY مجموعة ORDER BY ترتيب)`. `PARTITION BY` يقسم النوافذ، و`ORDER BY` يرتب داخلها.
- `ROW_NUMBER` يعطي أرقامًا فريدة، و`RANK` يعطي المتعادلين الرقم نفسه ثم يقفز، و`DENSE_RANK` يعطي المتعادلين الرقم نفسه دون قفز.
- `LAG(x)` قيمة الصف السابق و`LEAD(x)` قيمة اللاحق، ويمكن تمرير إزاحة وقيمة افتراضية: `LAG(x, 1, 0)`.
- المجموع الجاري: `SUM(x) OVER (ORDER BY d ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`. وبدون إطار صريح مع `ORDER BY` يكون الإطار الافتراضي حتى الصف الحالي مع معالجة التعادل كمجموعة واحدة؛ لذلك حدّد الإطار صراحة في التحليلات الدقيقة.
- `NTILE(4)` يقسم الصفوف إلى أرباع، و`PERCENT_RANK` و`CUME_DIST` يعطيان موقعًا نسبيًا.

### مثال محلول
رتّب عمليات البيع زمنيًا، واعرض قيمة كل عملية والمجموع الجاري للإيراد وتغير القيمة عن العملية السابقة:

```sql
WITH sales AS (
    SELECT id, sale_date, product,
           quantity * unit_price AS amount
    FROM edu_sales
)
SELECT sale_date,
       product,
       amount,
       LAG(amount) OVER (ORDER BY sale_date, id) AS prev_amount,
       amount - LAG(amount) OVER (ORDER BY sale_date, id) AS change_from_prev,
       SUM(amount) OVER (
           ORDER BY sale_date, id
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_revenue
FROM sales
ORDER BY sale_date, id;
```

**النتيجة المتوقعة:** 7 صفوف؛ المجموع الجاري في آخر صف (2026-03-20) يساوي 20340.00، وقيمة التغير في أول صف `NULL` لعدم وجود عملية سابقة.

### تمرين 1
اعرض أعلى طالبين من حيث الدرجة في كل مقرر، مع اسم المقرر واسم الطالب والدرجة ورقم الترتيب داخل المقرر.

**تلميح:** رقّم بـ `ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY grade DESC)` داخل CTE، ثم صفِّ `rn <= 2` في الخارج لأن دوال النوافذ لا تُصفّى في `WHERE` نفسها.

<details>
<summary>الحل</summary>

```sql
WITH ranked AS (
    SELECT co.title AS course_title,
           s.full_name,
           e.grade,
           ROW_NUMBER() OVER (
               PARTITION BY e.course_id
               ORDER BY e.grade DESC, s.full_name ASC
           ) AS rn
    FROM edu_enrollments AS e
    INNER JOIN edu_students AS s ON s.id = e.student_id
    INNER JOIN edu_courses AS co ON co.id = e.course_id
)
SELECT course_title, full_name, grade, rn
FROM ranked
WHERE rn <= 2
ORDER BY course_title ASC, rn ASC;
```

</details>

### تمرين 2
احسب إيراد كل فئة ونسبته من إجمالي الإيرادات باستخدام دالة نافذة على نتيجة مجمعة.

**تلميح:** جمّع أولًا في CTE، ثم `SUM(revenue) OVER ()` يعطي الإجمالي العام لكل صف.

<details>
<summary>الحل</summary>

```sql
WITH category_revenue AS (
    SELECT category,
           SUM(quantity * unit_price) AS revenue
    FROM edu_sales
    GROUP BY category
)
SELECT category,
       revenue,
       ROUND(100.0 * revenue / SUM(revenue) OVER (), 2) AS share_pct,
       RANK() OVER (ORDER BY revenue DESC) AS revenue_rank
FROM category_revenue
ORDER BY revenue DESC;
```

</details>

### سؤال تقويم
لماذا لا يصح كتابة شرط على `ROW_NUMBER()` داخل `WHERE` في الاستعلام نفسه؟

<details>
<summary>الإجابة</summary>

لأن `WHERE` تُنفذ منطقيًا قبل حساب دوال النوافذ، فلا تكون قيمة الترقيم موجودة بعد. الحل حساب الترقيم في CTE أو استعلام فرعي، ثم التصفية عليه في الاستعلام الخارجي.

</details>

---

## الوحدة 10: التصميم والتطبيع والمفاتيح والعلاقات وERD والقيود المتقدمة

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يحوّل وصفًا لفظيًا إلى مخطط ERD بكيانات وصفات وعلاقات ودرجات مشاركة (واحد-لكثير، كثير-لكثير).
2. يطبق التطبيع حتى الصورة الثالثة 3NF ويشرح شذوذ الإدخال والتحديث والحذف الذي يمنعه.
3. يختار المفاتيح الأساسية والخارجية والفريدة والمركبة ويضبط سلوك الحذف والتحديث المرجعي.

### شرح موجز
- خطوات التصميم: تحديد الكيانات، ثم الصفات، ثم العلاقات ودرجتها، ثم المفاتيح، ثم تحويل كثير-لكثير إلى جدول وسيط بمفتاح مركب أو بديل.
- 1NF: قيم ذرية ولا مجموعات مكررة في الخلية. 2NF: لا اعتماد جزئي على جزء من مفتاح مركب. 3NF: لا اعتماد انتقالي؛ كل صفة غير مفتاحية تعتمد على المفتاح كاملًا ومباشرة. BCNF صورة أشد عند تعدد المفاتيح المرشحة.
- مثال شذوذ: تخزين اسم المدينة داخل كل طالب يجعل تغيير اسمها تحديثًا لصفوف كثيرة، وحذف آخر طالب منها يفقد معلومة المدينة. الحل جدول مدن مستقل ومفتاح خارجي، كما في جداول `edu_`.
- سلوك المفتاح الخارجي: `ON DELETE RESTRICT/NO ACTION` يمنع حذف الأب وله أبناء، و`CASCADE` يحذف الأبناء، و`SET NULL` يفرّغ الرابط إن سمح العمود. اختر بوعي؛ `CASCADE` خطير على البيانات التاريخية.
- قيود متقدمة: `UNIQUE` مركب، `CHECK` متعدد الأعمدة، `EXCLUDE` لمنع تداخل فترات، مفاتيح مولدة `GENERATED ALWAYS AS IDENTITY`، وأعمدة محسوبة `GENERATED ALWAYS AS (...) STORED`.
- ارسم ERD قبل كتابة DDL، ووثّق قرارات التصميم: لماذا هذا المفتاح؟ ما قواعد العمل؟ ما الذي يحدث عند الحذف؟

### مثال محلول
تصميم مكتبة إعارة: عضو وكتاب ونسخة وإعارة. العلاقة كثير-لكثير بين الأعضاء والنسخ عبر جدول الإعارات، مع قيد يمنع إرجاعًا قبل الإعارة:

```sql
DROP TABLE IF EXISTS edu_loans, edu_copies, edu_members, edu_library_books CASCADE;

CREATE TABLE edu_members (
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name TEXT NOT NULL,
    email     TEXT NOT NULL UNIQUE
);

CREATE TABLE edu_library_books (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title TEXT NOT NULL,
    isbn  TEXT NOT NULL UNIQUE
);

CREATE TABLE edu_copies (
    id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES edu_library_books(id) ON DELETE RESTRICT,
    barcode TEXT NOT NULL UNIQUE
);

CREATE TABLE edu_loans (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id   INTEGER NOT NULL REFERENCES edu_members(id) ON DELETE RESTRICT,
    copy_id     INTEGER NOT NULL REFERENCES edu_copies(id) ON DELETE RESTRICT,
    loaned_on   DATE NOT NULL DEFAULT CURRENT_DATE,
    returned_on DATE,
    CHECK (returned_on IS NULL OR returned_on >= loaned_on)
);

INSERT INTO edu_members (full_name, email) VALUES
    ('سارة العتيبي', 'sara@example.edu'),
    ('محمد الشمري', 'mohammed@example.edu');
INSERT INTO edu_library_books (title, isbn) VALUES
    ('مدخل إلى قواعد البيانات', '978-000-0001');
INSERT INTO edu_copies (book_id, barcode) VALUES (1, 'BC-001'), (1, 'BC-002');
INSERT INTO edu_loans (member_id, copy_id, loaned_on) VALUES
    (1, 1, DATE '2026-04-01');

SELECT m.full_name, b.title, c.barcode, l.loaned_on, l.returned_on
FROM edu_loans AS l
INNER JOIN edu_members AS m ON m.id = l.member_id
INNER JOIN edu_copies AS c ON c.id = l.copy_id
INNER JOIN edu_library_books AS b ON b.id = c.book_id
ORDER BY l.loaned_on ASC;
```

### تمرين 1
جدول غير مطبّع: `orders(order_id, customer_name, customer_city, product1, product2, product3)`. حدد مخالفات 1NF و3NF، واكتب مخطط الجداول المطبّعة بأسماء الجداول والمفاتيح فقط.

**تلميح:** الأعمدة المكررة للمنتجات مخالفة ذرية/تكرار، ومدينة العميل تعتمد على العميل لا على الطلب.

<details>
<summary>الحل</summary>

```text
المخالفات:
- product1..product3 مجموعة مكررة وعدد منتجات محدود قسرًا: مخالفة 1NF وتصميم جامد.
- customer_city تعتمد على العميل لا على order_id: اعتماد انتقالي يخالف 3NF.

المخطط المطبّع:
customers(customer_id PK, full_name, city_id FK -> cities.id)
cities(city_id PK, name UNIQUE)
products(product_id PK, name, unit_price)
orders(order_id PK, customer_id FK -> customers.id, ordered_on)
order_items(order_id FK, product_id FK, quantity, unit_price_at_sale,
            PK(order_id, product_id))
```

</details>

### تمرين 2
أنشئ جدول حجوزات قاعات يمنع حجزين متداخلين للقاعة نفسها في اليوم نفسه بفترتين زمنيتين، باستخدام قيد `EXCLUDE` مع نوع `tsrange` (قد تحتاج إضافة `btree_gist` في خادم كامل؛ إن لم تتوفر في المتصفح فاكتب التصميم واشرحه دون تنفيذ).

**تلميح:** الصيغة: `EXCLUDE USING gist (room_id WITH =, period WITH &&)`.

<details>
<summary>الحل</summary>

```sql
-- مثال خادم كامل فقط: لا تنفّذه في معمل المتصفح، فإضافة btree_gist غير متاحة فيه وسيفشل الإنشاء.
-- على خادم PostgreSQL كامل نفّذ أولًا: CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE edu_room_bookings (
    id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id INTEGER NOT NULL,
    period  TSRANGE NOT NULL,
    booked_by TEXT NOT NULL,
    EXCLUDE USING gist (room_id WITH =, period WITH &&)
);

INSERT INTO edu_room_bookings (room_id, period, booked_by) VALUES
    (1, tsrange('2026-05-01 09:00', '2026-05-01 11:00'), 'سارة');
-- إدخال حجز متداخل للقاعة 1 في الفترة نفسها سيرفضه القيد.
```

</details>

### سؤال تقويم
متى تختار `ON DELETE CASCADE` ومتى تختار `RESTRICT`؟ أعط مثالًا لكل منهما.

<details>
<summary>الإجابة</summary>

`CASCADE` لبيانات تابعة لا معنى لها دون الأب، مثل بنود طلب يُحذف طلبها نهائيًا في نظام تجريبي. و`RESTRICT` لحماية سجلات تاريخية أو مالية، مثل منع حذف طالب له درجات مسجلة أو عضو له إعارات قائمة، حتى تُعالج التبعيات صراحة أولًا.

</details>

---

## الوحدة 11: العروض والفهارس وEXPLAIN وتحسين الأداء والمعاملات

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. ينشئ `VIEW` لتبسيط استعلام متكرر ويفرق بينه وبين `MATERIALIZED VIEW`.
2. ينشئ فهارس مناسبة لأنماط البحث والربط والترتيب ويقرأ خطة تنفيذ بـ `EXPLAIN`.
3. ينفذ تعديلات متعددة الخطوات داخل معاملة آمنة بـ `BEGIN/COMMIT/ROLLBACK` ونقاط الحفظ.

### شرح موجز
- العرض View استعلام محفوظ يتصرف كجدول للقراءة، ويُعاد تنفيذه عند كل استخدام؛ مناسب لتوحيد تعريف مؤشر وإخفاء تعقيد الربط. العرض المادي Materialized يخزن النتيجة فعليًا فيسرّع القراءة مقابل حداثة البيانات، ويُحدّث بـ `REFRESH MATERIALIZED VIEW`.
- الفهرس بنية تسرّع البحث والربط والترتيب مقابل مساحة وبطء نسبي في الكتابة. B-tree للمساواة والمدى والترتيب، وHash للمساواة، وGIN للنصوص الكاملة وJSONB والمصفوفات، وGiST للهندسة والمدى. فهرس مركب يخدم شروطًا تبدأ بأعمدته الأولى، وفهرس جزئي بـ `WHERE`، وفهرس تعبيري على `LOWER(email)` مثلًا.
- `EXPLAIN` يعرض خطة التنفيذ التقديرية، و`EXPLAIN ANALYZE` ينفذ فعليًا ويعرض الأزمنة الحقيقية (احذر معه على تعديلات). ابحث عن `Seq Scan` على جداول كبيرة، وتقديرات صفوف بعيدة عن الفعلية، وعمليات فرز مكلفة. على جداول تعليمية صغيرة قد يختار المخطط المسح التسلسلي صوابًا لأن الفهرس لا يفيد.
- المعاملة تجعل خطوات متعددة وحدة واحدة: تنجح كلها أو تُلغى كلها (Atomicity ضمن ACID). `SAVEPOINT` يسمح بالتراجع الجزئي. مستويات العزل تتحكم في ما تراه المعاملات المتزامنة، والأقفال تمنع تعارض التعديلات.
- تحسين الأداء منهجية: قِس أولًا، وافهم الخطة، وأضف فهرسًا مستهدفًا، وأعد القياس؛ لا تضف فهارس عشوائيًا.

### مثال محلول
أنشئ عرضًا لمؤشرات الطلاب، وفهرسًا على مفتاح الربط، وافحص خطة استعلام، ثم نفّذ تحديثًا داخل معاملة:

```sql
CREATE OR REPLACE VIEW edu_student_summary AS
SELECT s.id,
       s.full_name,
       c.name AS city_name,
       COUNT(e.course_id) AS courses_count,
       ROUND(COALESCE(AVG(e.grade), 0), 2) AS avg_grade
FROM edu_students AS s
INNER JOIN edu_cities AS c ON c.id = s.city_id
LEFT JOIN edu_enrollments AS e ON e.student_id = s.id
GROUP BY s.id, s.full_name, c.name;

SELECT *
FROM edu_student_summary
WHERE avg_grade >= 85
ORDER BY avg_grade DESC;

CREATE INDEX IF NOT EXISTS idx_enrollments_student
    ON edu_enrollments (student_id);

EXPLAIN
SELECT *
FROM edu_enrollments
WHERE student_id = 1;

BEGIN;
UPDATE edu_enrollments
SET grade = grade + 1
WHERE student_id = 1 AND course_id = 1 AND grade < 100;
SELECT student_id, course_id, grade
FROM edu_enrollments
WHERE student_id = 1;
COMMIT;
```

### تمرين 1
أنشئ عرضًا ماديًا لإيراد كل شهر من `edu_sales`، واعرضه، ثم اشرح متى يحتاج تحديثًا.

**تلميح:** `CREATE MATERIALIZED VIEW ... AS SELECT ...`، والتحديث بـ `REFRESH MATERIALIZED VIEW`.

<details>
<summary>الحل</summary>

```sql
DROP MATERIALIZED VIEW IF EXISTS edu_monthly_revenue;
CREATE MATERIALIZED VIEW edu_monthly_revenue AS
SELECT DATE_TRUNC('month', sale_date)::date AS month,
       COUNT(*) AS orders_count,
       SUM(quantity * unit_price) AS revenue
FROM edu_sales
GROUP BY DATE_TRUNC('month', sale_date);

SELECT *
FROM edu_monthly_revenue
ORDER BY month ASC;

-- بعد إدخال مبيعات جديدة، النتيجة المخزنة لا تتحدث تلقائيًا:
REFRESH MATERIALIZED VIEW edu_monthly_revenue;
```

</details>

### تمرين 2
اكتب معاملة تحوّل درجة طالب من مقرر إلى آخر بأمان: احذف تسجيل الطالب 8 في المقرر 3 وأدخله في المقرر 4 بالدرجة نفسها، مع نقطة حفظ وتراجع تجريبي ثم تنفيذ فعلي منفصل.

**تلميح:** اقرأ الدرجة أولًا، ثم داخل `BEGIN` نفّذ الحذف والإدخال وتحقق قبل `COMMIT`. للتجربة الآمنة استبدل `COMMIT` بـ `ROLLBACK`.

<details>
<summary>الحل</summary>

```sql
BEGIN;

SAVEPOINT before_transfer;

DELETE FROM edu_enrollments
WHERE student_id = 8 AND course_id = 3;

INSERT INTO edu_enrollments (student_id, course_id, grade)
VALUES (8, 4, 59);

SELECT *
FROM edu_enrollments
WHERE student_id = 8;
-- النتيجة التجريبية: صف واحد (8, 4, 59). تراجع عنها الآن إلى نقطة الحفظ:
ROLLBACK TO SAVEPOINT before_transfer;

-- التنفيذ الفعلي المنفصل بعد نجاح التجربة:
DELETE FROM edu_enrollments
WHERE student_id = 8 AND course_id = 3;

INSERT INTO edu_enrollments (student_id, course_id, grade)
VALUES (8, 4, 59);

SELECT *
FROM edu_enrollments
WHERE student_id = 8;
-- النتيجة النهائية بعد التثبيت: صف واحد (8, 4, 59).
COMMIT;
```

</details>

### سؤال تقويم
لماذا قد لا يستخدم PostgreSQL فهرسًا موجودًا في استعلام على جدول تعليمي صغير؟

<details>
<summary>الإجابة</summary>

لأن مخطط الاستعلام يقدّر التكلفة، ومسح جدول صغير كاملًا أرخص من القفز عبر الفهرس ثم الجدول. عدم استخدام الفهرس هنا قرار صحيح لا عطل، ويظهر الفرق عادة مع جداول كبيرة وشروط انتقائية.

</details>

---

## الوحدة 12: JSONB والمصفوفات والدوال والإجراءات والمشغلات والأمان والتصدير

### أهداف التعلم
بنهاية الوحدة يستطيع الطالب أن:
1. يخزن بيانات شبه مهيكلة في `JSONB` ومصفوفات ويستعلم عنها بعواملها الصحيحة.
2. يكتب دالة وإجراءً ومشغلًا بسيطًا ويحدد متى تكون البرمجة داخل القاعدة مناسبة.
3. يشرح نموذج الأدوار والصلاحيات وRLS وحدود تطبيقه داخل المتصفح، ويصدّر البيانات بأمان.

### شرح موجز
- `JSONB` يخزن JSON بصيغة ثنائية قابلة للفهرسة بـ GIN. العامل `->` يعيد JSON، و`->>` يعيد نصًا، و`@>` يتحقق من الاحتواء، و`?` من وجود مفتاح. القاعدة: الأعمدة العلائقية لما يُصفّى ويُربط ويُقيّد كثيرًا، وJSONB للخصائص المتغيرة حقًا.
- المصفوفات: نوع مثل `TEXT[]`، والاحتواء بـ `@>`، والعضوية بـ `= ANY(arr)`، وفكها لصفوف بـ `unnest(arr)`.
- الدوال: `CREATE FUNCTION ... RETURNS ... LANGUAGE sql/plpgsql`، وتُستدعى داخل الاستعلامات. الإجراءات `CREATE PROCEDURE` تُستدعى بـ `CALL` ويمكنها إدارة المعاملات على خادم كامل. المشغل Trigger ينفذ دالة تلقائيًا عند `INSERT/UPDATE/DELETE`، مناسب لتدقيق التغييرات وختم زمن التعديل، لكنه يخفي منطقًا يجب توثيقه واختباره.
- الأمان: الأدوار Roles هي وحدة الصلاحيات، و`GRANT/REVOKE` يمنح ويسحب صلاحيات على جداول وأعمدة وتسلسلات، وسياسات Row Level Security تصفّي الصفوف بحسب المستخدم. المبدأ: أقل صلاحية لازمة، ولا حسابات مشتركة، ولا بيانات حساسة في بيئة تعليمية.
- **حد المتصفح:** في PGlite تعمل البيانات محليًا لمستخدم واحد؛ أوامر الأدوار والصلاحيات وRLS و`COPY` من/إلى ملفات الخادم لا تحاكي خادمًا إنتاجيًا متعدد المستخدمين، فتُدرس مفاهيميًا هنا وتُطبق على خادم مُدار. التصدير العملي في المعمل من زر CSV، وعلى خادم كامل: `COPY (SELECT ...) TO 'file.csv' WITH CSV HEADER` بصلاحيات خادم، أو `\copy` من عميل psql.

### مثال محلول
جدول منتجات بخصائص JSONB ووسوم مصفوفة، واستعلامات عليها، ودالة تقدير، ومشغل ختم تعديل:

```sql
DROP TABLE IF EXISTS edu_products CASCADE;
CREATE TABLE edu_products (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       TEXT NOT NULL,
    price      NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    tags       TEXT[] NOT NULL DEFAULT '{}',
    attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO edu_products (name, price, tags, attributes) VALUES
    ('حاسوب محمول', 3200, ARRAY['إلكترونيات','دراسة'],
     '{"brand":"AtheerBook","ram_gb":16,"color":"رمادي"}'::jsonb),
    ('سماعات', 250, ARRAY['إلكترونيات','صوت'],
     '{"brand":"AtheerSound","wireless":true}'::jsonb),
    ('كرسي مكتب', 650, ARRAY['أثاث','مكتب'],
     '{"material":"قماش","adjustable":true}'::jsonb);

-- المنتجات الإلكترونية، مع استخراج العلامة والذاكرة نصيًا إن وُجدتا (النتيجة: حاسوب محمول وسماعات)
SELECT name,
       attributes ->> 'brand' AS brand,
       attributes ->> 'ram_gb' AS ram_gb
FROM edu_products
WHERE tags @> ARRAY['إلكترونيات']
ORDER BY price DESC;

-- فك الوسوم إلى صفوف وعدّ المنتجات لكل وسم
SELECT tag, COUNT(*) AS products_count
FROM edu_products, unnest(tags) AS tag
GROUP BY tag
ORDER BY products_count DESC, tag ASC;

CREATE OR REPLACE FUNCTION edu_grade_label(p_grade NUMERIC)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN p_grade IS NULL THEN NULL
        WHEN p_grade >= 90 THEN 'A'
        WHEN p_grade >= 80 THEN 'B'
        WHEN p_grade >= 70 THEN 'C'
        WHEN p_grade >= 60 THEN 'D'
        ELSE 'F'
    END;
$$;

SELECT full_name, edu_grade_label(grade) AS label, grade
FROM edu_students AS s
INNER JOIN edu_enrollments AS e ON e.student_id = s.id
ORDER BY grade DESC
LIMIT 5;

CREATE OR REPLACE FUNCTION edu_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_touch ON edu_products;
CREATE TRIGGER trg_products_touch
BEFORE UPDATE ON edu_products
FOR EACH ROW
EXECUTE FUNCTION edu_touch_updated_at();

UPDATE edu_products SET price = 2999 WHERE name = 'حاسوب محمول';
SELECT name, price, updated_at FROM edu_products ORDER BY id ASC;
```

### تمرين 1
اعرض أسماء المنتجات التي تحمل وسم «دراسة» أو خاصية `wireless` قيمتها صحيحة، مع العلامة التجارية إن وجدت.

**تلميح:** الوسم بـ `'دراسة' = ANY(tags)`، والخاصية بـ `attributes @> '{"wireless":true}'::jsonb`.

<details>
<summary>الحل</summary>

```sql
SELECT name,
       attributes ->> 'brand' AS brand
FROM edu_products
WHERE 'دراسة' = ANY(tags)
   OR attributes @> '{"wireless": true}'::jsonb
ORDER BY name ASC;
```

</details>

### تمرين 2
اكتب إجراءً يضيف طالبًا جديدًا إلى `edu_students` بمعلمات الاسم والمدينة والمستوى وسنة الالتحاق، ثم استدعه لطالب تجريبي واعرضه. واشرح باختصار لماذا لا تطبق صلاحيات حقيقية داخل معمل المتصفح.

**تلميح:** `CREATE PROCEDURE ... LANGUAGE plpgsql AS $$ BEGIN INSERT ...; END; $$;` ثم `CALL`. رقم الطالب يُمرر صراحة لأن الجدول التعليمي لا يستخدم تسلسلًا.

<details>
<summary>الحل</summary>

```sql
CREATE OR REPLACE PROCEDURE edu_add_student(
    p_id INTEGER,
    p_full_name TEXT,
    p_city_id INTEGER,
    p_level INTEGER,
    p_enrolled_year INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO edu_students (id, full_name, city_id, level, enrolled_year)
    VALUES (p_id, p_full_name, p_city_id, p_level, p_enrolled_year);
END;
$$;

-- حذف أي نسخة سابقة من الطالب التجريبي حتى ينجح إعادة تشغيل الحل:
DELETE FROM edu_students WHERE id = 9;
CALL edu_add_student(9, 'طالب تجريبي', 1, 1, 2026);

SELECT *
FROM edu_students
WHERE id = 9;
```

شرح الأمان: معمل المتصفح قاعدة محلية لمستخدم واحد بلا خادم ولا حسابات متزامنة، فمنح الصلاحيات وسحبها وسياسات RLS لا تحمي بيانات من مستخدمين آخرين فعليًا هنا. تُتعلم الصياغة والمفاهيم، وتُطبق الحماية الحقيقية على خادم PostgreSQL مُدار بأدوار وصلاحيات دنيا ونسخ احتياطي ومراقبة.

</details>

### سؤال تقويم
متى تختار عمودًا علائقيًا عاديًا بدل تخزين القيمة داخل `JSONB`؟

<details>
<summary>الإجابة</summary>

عندما تكون القيمة ثابتة البنية وتُستخدم كثيرًا في التصفية أو الربط أو القيود أو التجميع، مثل السعر أو المدينة؛ فالعمود العادي أوضح نوعًا وأسهل قيدًا وفهرسة وتحليلًا. يُحتفظ بـ JSONB للخصائص المتغيرة بين الصفوف أو القادمة من مصدر خارجي شبه مهيكل.

</details>

---

## خطة تقويم المسار كاملًا

| الوحدة | دليل الإتقان |
|---|---|
| 1. الاسترجاع والتصفية | استعلام تصفية وترتيب صحيح من أول محاولة أو بعد تصحيح ذاتي |
| 2. التجميع | مؤشر لكل مجموعة مع `HAVING` في موضعها الصحيح |
| 3. الربط | ربط ثلاثة جداول دون تكرار غير مقصود للصفوف |
| 4. الاستعلامات الفرعية وCTE | حل مسألة من خطوتين بصياغة مقروءة |
| 5. الإنشاء والقيود | جدول بقيود سليمة وتعديل وحذف مشروطان وآمنان |
| 6. المشروع التحليلي | استعلام مؤشرات صحيح وملف CSV مُتحقق منه |
| 7. الدوال وCASE والتواريخ | تصنيف مشروط ومعالجة NULL وتحويل أنواع وتاريخ صحيح |
| 8. المجموعات وCTE التكراري | اختيار UNION/INTERSECT/EXCEPT وEXISTS وتتبع هرمية دون دورات |
| 9. دوال النوافذ | ترتيب داخل مجموعات ومجموع جارٍ ومقارنة زمنية بإطار صريح |
| 10. التصميم والتطبيع | ERD سليم ومخطط 3NF وقيود وسلوك حذف مبرر |
| 11. العروض والأداء والمعاملات | عرض موثق وفهرس مبرر وقراءة خطة ومعاملة آمنة |
| 12. JSONB والبرمجة والأمان | استعلام JSONB/مصفوفة ودالة أو مشغل مختبر وخطة صلاحيات وتصدير آمن |

**ملاحظة للمعلم:** صُممت التمارين على بيانات افتراضية تعليمية فقط. عند استخدام هذا المسار في دراسة بحثية لقياس أثر التعلم، تُجمع بيانات الطلاب بموافقتهم ووفق موافقات أخلاقيات البحث المعمول بها، وتُحفظ مجهولة الهوية.

---

## ملحق أ: بنك المهارات الدقيقة (120 مهارة فرعية)
استخدمه قائمة إتقان قبل الدراسة وبعدها: ضع في خانة الإتقان `0` لم أبدأ، `1` أعرف الفكرة، `2` أطبق بمساعدة، `3` أطبق مستقلًا، `4` أشرح وأصحح لغيري. في البحث، سجّل الدرجة قبل التدخل وبعده لكل مهارة، واحسب المتوسط لكل مجال.

### أ. الاستعلام الأساسي

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 1 | اختيار أعمدة محددة بدل SELECT * |  |  |
| 2 | الأسماء المستعارة AS للأعمدة والجداول |  |  |
| 3 | DISTINCT لإزالة التكرار |  |  |
| 4 | WHERE بشروط مقارنة |  |  |
| 5 | AND وOR وNOT وأقواس الأولوية |  |  |
| 6 | IN وNOT IN |  |  |
| 7 | BETWEEN للمدى الشامل |  |  |
| 8 | LIKE وILIKE بأنماط % و_ |  |  |
| 9 | IS NULL وIS NOT NULL |  |  |
| 10 | ORDER BY متعدد الأعمدة وLIMIT وOFFSET |  |  |

### ب. الدوال والتحويل

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 11 | UPPER وLOWER وINITCAP |  |  |
| 12 | LENGTH وTRIM وSUBSTRING وPOSITION |  |  |
| 13 | CONCAT وعامل || وREPLACE |  |  |
| 14 | ROUND وABS وCEIL وFLOOR وMOD |  |  |
| 15 | POWER وSQRT والحساب العشري الآمن |  |  |
| 16 | EXTRACT لأجزاء التاريخ |  |  |
| 17 | DATE_TRUNC للتجميع الزمني |  |  |
| 18 | INTERVAL وإضافة الفترات وطرح التواريخ |  |  |
| 19 | TO_CHAR وTO_DATE للتنسيق والتحويل |  |  |
| 20 | CASE وCAST وCOALESCE وNULLIF |  |  |

### ج. التجميع

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 21 | COUNT(*) مقابل COUNT(column) |  |  |
| 22 | SUM وAVG وMIN وMAX |  |  |
| 23 | GROUP BY بعمود واحد |  |  |
| 24 | GROUP BY متعدد الأعمدة |  |  |
| 25 | HAVING مقابل WHERE |  |  |
| 26 | COUNT(DISTINCT ...) |  |  |
| 27 | FILTER (WHERE ...) داخل التجميع |  |  |
| 28 | STRING_AGG لدمج النصوص |  |  |
| 29 | ARRAY_AGG لتجميع القيم |  |  |
| 30 | ROLLUP وCUBE وGROUPING SETS |  |  |

### د. الربط

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 31 | INNER JOIN بشرط ON |  |  |
| 32 | LEFT JOIN وكشف غياب التطابق |  |  |
| 33 | RIGHT وFULL JOIN ومتى يلزمهما |  |  |
| 34 | CROSS JOIN وحاصل الضرب الديكارتي |  |  |
| 35 | الربط الذاتي Self Join |  |  |
| 36 | ربط ثلاثة جداول فأكثر |  |  |
| 37 | الربط مع التجميع دون تضخيم العد |  |  |
| 38 | COUNT(عمود) مقابل COUNT(*) مع LEFT JOIN |  |  |
| 39 | شروط إضافية في ON مقابل WHERE |  |  |
| 40 | تشخيص تكرار الصفوف بعد الربط |  |  |

### هـ. الاستعلامات الفرعية وCTE والمجموعات

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 41 | استعلام فرعي بقيمة مفردة |  |  |
| 42 | IN مع استعلام فرعي |  |  |
| 43 | EXISTS وNOT EXISTS |  |  |
| 44 | استعلام مترابط Correlated |  |  |
| 45 | ANY وALL في المقارنات |  |  |
| 46 | جدول مشتق في FROM |  |  |
| 47 | WITH لخطوات وسيطة مسماة |  |  |
| 48 | CTE متعدد الخطوات |  |  |
| 49 | CTE تكراري للهرميات |  |  |
| 50 | UNION وUNION ALL وINTERSECT وEXCEPT |  |  |

### و. التحليل المتقدم والنوافذ

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 51 | ROW_NUMBER داخل أقسام |  |  |
| 52 | RANK وDENSE_RANK والتعادل |  |  |
| 53 | LAG وLEAD والتغير عن السابق |  |  |
| 54 | FIRST_VALUE وLAST_VALUE |  |  |
| 55 | NTILE للشرائح الربعية |  |  |
| 56 | PERCENT_RANK وCUME_DIST |  |  |
| 57 | مجموع جارٍ بإطار ROWS صريح |  |  |
| 58 | متوسط متحرك بإطار منزلق |  |  |
| 59 | نسبة الصف من إجمالي قسمه |  |  |
| 60 | أعلى N لكل مجموعة بنافذة وCTE |  |  |

### ز. التصميم والتطبيع

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 61 | تحديد الكيانات والصفات من وصف لفظي |  |  |
| 62 | رسم ERD ودرجات العلاقات |  |  |
| 63 | واحد-لكثير وكثير-لكثير وجدول وسيط |  |  |
| 64 | المفتاح الأساسي والمرشح والبديل |  |  |
| 65 | المفتاح الخارجي وسلامة المرجعية |  |  |
| 66 | 1NF والقيم الذرية |  |  |
| 67 | 2NF والاعتماد الجزئي |  |  |
| 68 | 3NF والاعتماد الانتقالي |  |  |
| 69 | BCNF عند تعدد المفاتيح المرشحة |  |  |
| 70 | توثيق قواعد العمل وقرارات التصميم |  |  |

### ح. DDL والقيود

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 71 | CREATE TABLE بأنواع مناسبة |  |  |
| 72 | PRIMARY KEY مفرد ومركب |  |  |
| 73 | NOT NULL وDEFAULT |  |  |
| 74 | UNIQUE مفرد ومركب |  |  |
| 75 | CHECK بسيط ومتعدد الأعمدة |  |  |
| 76 | REFERENCES وسلوك ON DELETE/UPDATE |  |  |
| 77 | GENERATED AS IDENTITY والتسلسلات |  |  |
| 78 | الأعمدة المحسوبة STORED |  |  |
| 79 | ALTER TABLE إضافة وتعديل وحذف |  |  |
| 80 | DROP وTRUNCATE والفرق بينهما بأمان |  |  |

### ط. DML وتعديل البيانات

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 81 | INSERT بصف وصفوف متعددة |  |  |
| 82 | INSERT ... SELECT |  |  |
| 83 | INSERT ... RETURNING |  |  |
| 84 | ON CONFLICT DO NOTHING |  |  |
| 85 | ON CONFLICT DO UPDATE (Upsert) |  |  |
| 86 | UPDATE بشرط آمن ومعاينة قبله |  |  |
| 87 | UPDATE ... FROM بربط جدول |  |  |
| 88 | DELETE بشرط ومعاينة قبله |  |  |
| 89 | DELETE ... USING |  |  |
| 90 | MERGE للمزامنة بين مصدر وهدف |  |  |

### ي. العروض والأداء والمعاملات

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 91 | CREATE VIEW واستخدامه |  |  |
| 92 | CREATE OR REPLACE VIEW |  |  |
| 93 | MATERIALIZED VIEW وتحديثه |  |  |
| 94 | فهرس B-tree على عمود بحث |  |  |
| 95 | فهرس مركب وترتيب أعمدته |  |  |
| 96 | فهرس جزئي وتعبيري وGIN |  |  |
| 97 | EXPLAIN وقراءة خطة التنفيذ |  |  |
| 98 | EXPLAIN ANALYZE بحذر وقياس فعلي |  |  |
| 99 | BEGIN وCOMMIT وROLLBACK |  |  |
| 100 | SAVEPOINT ومستويات العزل والأقفال |  |  |

### ك. JSONB والمصفوفات والبرمجة

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 101 | تخزين JSONB واختيار موضعه الصحيح |  |  |
| 102 | عاملا -> و->> واستخراج القيم |  |  |
| 103 | @> للاحتواء و? لوجود مفتاح |  |  |
| 104 | jsonb_build_object وjsonb_agg |  |  |
| 105 | مصفوفات TEXT[] وANY و@> |  |  |
| 106 | unnest لفك المصفوفة صفوفًا |  |  |
| 107 | دالة SQL بمعلمات وقيمة راجعة |  |  |
| 108 | دالة PL/pgSQL بمنطق شرطي |  |  |
| 109 | إجراء PROCEDURE وCALL |  |  |
| 110 | مشغل Trigger ودالته واختباره |  |  |

### ل. الأمان والتصدير والتشغيل

| # | المهارة الفرعية | الإتقان 0–4 | دليل الإتقان/ملاحظة |
|---|---|---|---|
| 111 | الأدوار Roles ومبدأ أقل صلاحية |  |  |
| 112 | GRANT وREVOKE على الجداول |  |  |
| 113 | صلاحيات الأعمدة والتسلسلات |  |  |
| 114 | Row Level Security وسياساتها |  |  |
| 115 | حماية البيانات الحساسة وإخفاؤها |  |  |
| 116 | تصدير CSV من المعمل والتحقق منه |  |  |
| 117 | COPY و\copy على خادم كامل |  |  |
| 118 | النسخ الاحتياطي والاستعادة مفاهيميًا |  |  |
| 119 | فحص المخطط information_schema |  |  |
| 120 | توثيق الاستعلام ونتائجه لقابلية إعادة الإنتاج |  |  |

---

## ملحق ب: بنك 60 تحديًا قصيرًا متدرجًا
تحديات تطبيقية قصيرة على الجداول التعليمية أو جداول تنشئها بنفسك. نفّذ كل تحدٍّ في المعمل، واحفظ الاستعلام ونتيجته وملاحظة واحدة عما تعلمته. المستويات داخل كل مجال متدرجة من الأساسي إلى المتقدم، ويمكن استخدامها اختبارات قصيرة أو مهام أسبوعية أو بنودًا في دراسة قبلية/بعدية بدرجات جزئية لصحة المنطق والتنفيذ والتحقق.

### تحديات: الاستعلام والتصفية

1. **(أساسي)** اعرض طلاب مدينتين محددتين في مستوى واحد مرتبين بالاسم.
2. **(أساسي)** اعرض مبيعات فئة واحدة بين تاريخين بقيمة عملية فوق حد تختاره.
3. **(متوسط)** ابحث عن منتجات يبدأ اسمها بحرف معين أو يحتوي مقطعًا نصيًا.
4. **(متوسط)** اعرض الطلاب الذين التحقوا قبل سنة معينة ومستواهم فردي العدد.
5. **(متقدم)** اعرض أغلى خمس عمليات بيع مع كسر التعادل بالتاريخ.
6. **(متقدم)** اعرض المقررات التي ساعاتها أكبر من متوسط الساعات دون كتابة الرقم يدويًا.

### تحديات: الدوال والتواريخ وCASE

7. **(أساسي)** حوّل أسماء الطلاب إلى صيغة موحدة واعرض طول كل اسم.
8. **(أساسي)** صنّف عمليات البيع إلى صغيرة ومتوسطة وكبيرة بحدود تبررها.
9. **(متوسط)** احسب عمر كل عملية بيع بالأيام حتى تاريخ مرجعي تختاره.
10. **(متوسط)** اعرض إيراد كل يوم من أيام الأسبوع عبر كامل الفترة.
11. **(متقدم)** استبدل أي درجة فارغة افتراضية بصفر دون تغيير البيانات الأصلية.
12. **(متقدم)** حوّل سنة الالتحاق إلى تقدير لعدد سنوات الدراسة المنقضية.

### تحديات: التجميع

13. **(أساسي)** احسب عدد الطلاب ومتوسط المستوى لكل سنة التحاق.
14. **(أساسي)** احسب نسبة الطلاب في كل مدينة من إجمالي الطلاب.
15. **(متوسط)** اعرض الفئات التي تجاوز عدد عملياتها حدًا معينًا فقط.
16. **(متوسط)** احسب أعلى وأدنى ومتوسط درجة لكل مقرر في استعلام واحد.
17. **(متقدم)** اجمع أسماء طلاب كل مدينة في خلية نصية واحدة مرتبة أبجديًا.
18. **(متقدم)** احسب إيراد كل فئة وكل منتج مع صف إجمالي باستخدام ROLLUP.

### تحديات: الربط

19. **(أساسي)** اعرض كل مدينة وعدد مقررات طلابها المميزة.
20. **(أساسي)** ابحث عن طلاب لم يسجلوا في أي مقرر واشرح طريقتين للحل.
21. **(متوسط)** اعرض أزواج طلاب من المدينة نفسها دون تكرار الزوج معكوسًا.
22. **(متوسط)** احسب متوسط درجات طلاب كل مدينة عبر الربط الثلاثي.
23. **(متقدم)** اعرض المقررات وعدد طلابها بمن فيهم مقرر بلا طلاب إن وجد.
24. **(متقدم)** قارن عدد الصفوف قبل الربط وبعده وفسّر أي تضخم.

### تحديات: الفرعي وCTE والمجموعات

25. **(أساسي)** اعرض الطلاب الذين متوسطهم فوق متوسط جميع الطلاب.
26. **(أساسي)** اعرض مقررات أخذها طلاب الرياض ولم يأخذها طلاب جدة.
27. **(متوسط)** اعرض طلابًا سجلوا في مقررين محددين معًا باستخدام INTERSECT.
28. **(متوسط)** اكتب CTE من ثلاث خطوات لأفضل مدينة من حيث متوسط الدرجات.
29. **(متقدم)** ابنِ هرمية متطلبات مقررات واعرض سلسلة متطلبات مقرر متقدم.
30. **(متقدم)** اعرض منتجات بيعت في شهرين مختلفين دون تكرار.

### تحديات: النوافذ والتحليل الزمني

31. **(أساسي)** رقّم درجات كل طالب من الأعلى إلى الأدنى داخل سجله.
32. **(أساسي)** احسب تغير إيراد كل شهر عن الشهر السابق ونسبته.
33. **(متوسط)** اعرض المجموع الجاري لعدد الطلاب بحسب سنة الالتحاق.
34. **(متوسط)** قسّم الطلاب إلى أرباع بحسب متوسط درجاتهم.
35. **(متقدم)** اعرض ثاني أعلى درجة في كل مقرر مع معالجة التعادل.
36. **(متقدم)** احسب متوسطًا متحركًا لإيراد ثلاث عمليات متتالية.

### تحديات: التصميم والتطبيع

37. **(أساسي)** حوّل وصف عيادة مواعيد إلى ERD بجداول ومفاتيح.
38. **(أساسي)** طبّع جدول فواتير مكرر البنود حتى 3NF وبرر كل فصل.
39. **(متوسط)** صمم جدول وسيطًا لعلاقة كثير-لكثير مع صفات للعلاقة نفسها.
40. **(متوسط)** اختر سلوك حذف لكل مفتاح خارجي في تصميم مكتبة وبرره.
41. **(متقدم)** صمم قيودًا تمنع درجة خارج المدى وتاريخ إرجاع قبل الإعارة.
42. **(متقدم)** راجع تصميمًا فيه اسم مدينة مكرر وبيّن شذوذات التحديث والحذف.

### تحديات: DDL وDML

43. **(أساسي)** أنشئ جدولًا بمفتاح مولد وقيد فريد مركب وعمود محسوب.
44. **(أساسي)** أدخل صفوفًا من استعلام مع تجاهل التعارضات.
45. **(متوسط)** حدّث أسعار فئة كاملة بنسبة مئوية داخل معاملة قابلة للتراجع.
46. **(متوسط)** احذف سجلات قديمة بعد معاينتها وعدّها في الخطوة نفسها.
47. **(متقدم)** زامن جدول هدف من مصدر بـ ON CONFLICT DO UPDATE.
48. **(متقدم)** أضف عمودًا بقيمة افتراضية ثم قيدًا يتحقق من بياناته القائمة.

### تحديات: العروض والأداء والمعاملات

49. **(أساسي)** أنشئ عرضًا لمؤشر شهري ووثّق تعريفه في تعليق.
50. **(أساسي)** قارن خطة استعلام قبل فهرس وبعده على بيانات مولدة كبيرة نسبيًا.
51. **(متوسط)** صمم فهرسًا مركبًا لاستعلام تصفية وترتيب وبرر ترتيب الأعمدة.
52. **(متوسط)** أنشئ عرضًا ماديًا وحدد سياسة تحديثه وحداثة بياناته.
53. **(متقدم)** نفّذ تحويل رصيد بين حسابين تجريبيين بمعاملة ونقطة حفظ.
54. **(متقدم)** اشرح من خطة تنفيذ أين يحدث المسح والفرز وما أثرهما.

### تحديات: JSONB والأمان والتصدير

55. **(أساسي)** خزّن خصائص منتج متغيرة في JSONB واستعلم عن خاصية واحدة.
56. **(أساسي)** فك وسوم منتجات واعرض أكثر وسم تكرارًا.
57. **(متوسط)** اكتب دالة تصنيف ودالة ترجع جدولًا واختبر حدودهما.
58. **(متوسط)** أنشئ مشغل تدقيق يسجل القيمة القديمة والجديدة لسعر منتج.
59. **(متقدم)** اكتب خطة صلاحيات قراءة فقط لمحلل على خادم كامل واشرح RLS.
60. **(متقدم)** صدّر نتيجة تحليلية CSV وتحقق من الصفوف والترميز والخصوصية.

**سلم تقدير مقترح لكل تحدٍّ (10 درجات):** صحة اختيار الجداول والعلاقات 2، منطق التصفية/التجميع/الربط 3، تنفيذ بلا أخطاء 2، التحقق من النتيجة وتفسيرها 2، وضوح الصياغة والتوثيق 1.
