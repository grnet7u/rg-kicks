# R&G kicks

SWE334-ийн Nike Kobe пүүзний дэлгүүр. Энэ хавтас нь VS Code болон Claude Code-д зориулсан ажилладаг React суурь төсөл. Дэлгүүрийн боломжуудыг `docs/IMPLEMENTATION.md`-ийн дарааллаар хэрэгжүүлнэ.

## Windows дээр эхлэх

1. VS Code дээр **File → Open Folder** сонгоод `rg-kicks` хавтсыг нээнэ.
2. **Terminal → New Terminal** сонгоод доорх командыг ажиллуулна. Энэ төсөл Node.js 24 болон npm ашиглана.

   ```powershell
   npm.cmd ci
   npm.cmd run dev
   ```

3. `http://localhost:5180` дээр **R&G kicks** гэсэн эхлэх дэлгэц гарна. Тусдаа терминал нээгээд `claude` ажиллуулна.

   ```text
   Read CLAUDE.md, README.md and docs/IMPLEMENTATION.md. Compare the plan with the repo, then start with Phase 0. Prioritize the November 10 local Defense 1 demo. Implement and verify one usable slice at a time. Tell me early if credentials or webhook registration block the sandbox payment demo.
   ```

## Тохиргоо

- Supabase төсөл бэлэн болсны дараа `.env.example`-ийг `.env.local` нэрээр хуулж, project URL болон publishable key бөглөнө. Эхлэх дэлгэцэд эдгээр утга шаардлагагүй.
- Supabase migration-ууд `supabase/migrations/`, серверийн функцууд `supabase/functions/` дотор байна. Bonum болон Botxon (QPay)-ийн шаардлагатай тохиргооны нэрс `supabase/functions/.env.example` файлд бий. Локал түлхүүрийг `supabase/functions/.env` (git-д орохгүй) файлд хийнэ. Бодит утгыг Supabase-ийн **Edge Function Secrets** дотор оруулна.
- Claude Code төслийн тогтмол дүрмийг `CLAUDE.md`-ээс уншина. Ажлын дараалал, ERD, шалгалт болон демогийн явцыг `docs/IMPLEMENTATION.md` дээр хөтөлнө.
- Өөрчлөлт бүрийн дараа `npm.cmd test`, `npm.cmd run build` ажиллуулна. Git дээр өөрийн нэр, имэйлээ тохируулаад хийсэн ажлаа үе шат бүрээр нь тусад нь commit хийнэ.

## Локал Supabase (Docker)

Docker Desktop асаалттай байх ёстой. Migration болон `supabase/seed.sql` автоматаар орно.

```powershell
npx.cmd supabase start      # анх удаа image татахад хэдэн минут болно
npx.cmd supabase status     # API URL, publishable (anon) key-г харуулна
npx.cmd supabase db reset   # schema + 10 демо бүтээгдэхүүнийг дахин үүсгэнэ
npm.cmd run demo:users      # демо админ + 2 хэрэглэгч (тус бүр 1 хүлээгдэж буй захиалга)
npm.cmd test                # RLS шалгалт локал stack ажиллаж байвал автоматаар явна
```

**Демо бүртгэлүүд.** `npm.cmd run demo:users` нь зөвхөн локал stack дээр `admin@rgkicks.test`, `customer1@rgkicks.test`, `customer2@rgkicks.test`-ийг үүсгэнэ (эсвэл нууц үгийг шинэчилнэ). Нууц үгс `.demo-accounts.local` файлд хадгалагдана. Энэ файл git-д орохгүй. `db reset` хийсний дараа дахин ажиллуулна.

Баталгаажуулах имэйлүүд локал Mailpit (`http://127.0.0.1:54324`) дээр ирнэ.

**Админ эрх.** Админ эрх нь `app_metadata.role` дотор хадгалагдана. Үүнийг зөвхөн сервер талаас өөрчилнө. Хэрэглэгч бүртгүүлсний дараа Supabase Studio-ийн SQL Editor дээр нэг удаа ажиллуулна:

```sql
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
where email = 'admin@example.com';
```

Дараа нь тухайн хэрэглэгч гарч дахин нэвтэрнэ. Ингэснээр шинэ JWT дотор `role` орно.

## Хавтасны бүтэц

```text
rg-kicks/
  src/                   React-ийн эх код, үндсэн загвар
    pages/                Хуудас бүрийн эх код
  supabase/
    migrations/           Өгөгдлийн сангийн өөрчлөлтүүд
    functions/            Bonum зэрэг серверийн функцууд
  tests/                  Ажиллагааны шалгалт
  docs/IMPLEMENTATION.md  Төлөвлөгөө, ERD, шалгалт, демо
  CLAUDE.md               Claude Code-д мөрдөх төслийн дүрэм
  .env.example            Хөтөчид ашиглах Supabase тохиргооны загвар
```
