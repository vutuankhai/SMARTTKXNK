-- ROLLBACK KHOI PHUC DOC PUBLIC SHIPMENTS TAM THOI.
-- CHI CHAY NEU CAN KHOI PHUC WEBSITE CU TRONG TINH HUONG KHAN CAP.
-- CAN HIEU RO: LENH NAY MO LAI QUYEN DOC CONG KHAI SHIPMENTS.
-- KHONG XOA owner_id, user_roles, trigger hoac du lieu nguoi dung.
begin;
drop policy if exists "Users read own shipments" on public.shipments;
drop policy if exists "Admins read all shipments" on public.shipments;
drop policy if exists "Users insert own shipments" on public.shipments;
drop policy if exists "Users update own shipments" on public.shipments;
drop policy if exists "Users delete own shipments" on public.shipments;
drop policy if exists "Admins manage all shipments" on public.shipments;
create policy "Public read shipments" on public.shipments
for select to public using (true);
commit;
