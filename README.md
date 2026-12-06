# Otázka dne ♡ — startovací balíček

Toto je první verze webu v češtině. Obsahuje veřejnou stránku, archiv a přihlašovací administraci.

## Co budeš potřebovat
- Bezplatný účet na [Supabase](https://supabase.com/)
- Bezplatný účet na [GitHub](https://github.com/)
- Bezplatné statické hostování, např. [Cloudflare Pages](https://pages.cloudflare.com/)

## 1. Vytvoř databázi
1. V Supabase založ nový projekt.
2. Otevři **SQL Editor → New query**.
3. Zkopíruj celý obsah souboru `supabase.sql` a spusť jej.
4. V **Authentication → Users** vytvoř svého uživatele (e-mail a heslo).
5. Zkopíruj jeho User UID.
6. V **SQL Editoru** spusť:
   ```sql
   drop policy if exists "only admin manages questions" on public.questions;
   create policy "only admin manages questions" on public.questions
   for all to authenticated
   using (auth.uid() = 'SEM_VLOZ_SVE_USER_UID'::uuid)
   with check (auth.uid() = 'SEM_VLOZ_SVE_USER_UID'::uuid);
   ```
7. V **Authentication → Settings** vypni veřejnou registraci uživatelů.
8. V **Project Settings → API** zkopíruj Project URL a anon/publishable key.

## 2. Připoj web k databázi
1. Udělej kopii `config.js.example` a pojmenuj ji `config.js`.
2. Doplň do ní Project URL a anon/publishable key.
3. `config.js` je potřeba nahrát spolu s ostatními soubory na hosting. Nepoužívej service_role/secret key — ten nikdy nepatří do webu.

## 3. Zveřejni web zdarma
1. Nahraj soubory do nového GitHub repository.
2. V Cloudflare Pages vyber **Create a project → Connect to Git** a vyber repository.
3. Framework preset nastav na **None**, build command nech prázdný a output directory nastav na `/`.
4. Po nasazení dostaneš veřejnou adresu webu.
5. Administrace bude na adrese `tvoje-adresa/admin.html`.

## 4. Přidávání otázek
1. Otevři `tvoje-adresa/admin.html`.
2. Přihlas se e-mailem a heslem, které sis vytvořila v Supabase.
3. Vyber datum a napiš otázku.
4. Ulož. Otázka se objeví v daný den.

## Důležité poznámky k první verzi
- Účastník dostane v prohlížeči náhodné ID uložené v localStorage. To brání běžnému opakovanému odeslání na stejném zařízení/prohlížeči, ale není to ověření skutečné identity: smazáním dat nebo jiným zařízením lze limit obejít.
- Přezdívky nejsou ověřené a kdokoliv s odkazem může stránku otevřít.
- Archiv zobrazuje starší otázky, počty odpovědí a po rozkliknutí i samotné odpovědi.
- Pro správné fungování musí být v databázi vždy otázka s dnešním datem (časové pásmo Europe/Prague).
- Bezplatné tarify služeb mají limity a podmínky, které se mohou měnit.

Pokud chceš opravdu spolehlivý limit jedné odpovědi na osobu, je potřeba přidat ověřování účastníků (např. jednorázový přístupový kód pro každého).
