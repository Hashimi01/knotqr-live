-- KnotQR world demo: 40 people in 40 cities, linked in long chains (bridged to the 12 base seeds). Safe to re-run.
with p(n,c,city) as (values ('Fatimetou','MR','Nouadhibou'),('Moussa','SN','Dakar'),('Awa','ML','Bamako'),('Karim','DZ','Algiers'),('Leila','TN','Tunis'),('Omar','EG','Alexandria'),('Nour','JO','Amman'),('Rania','LB','Beirut'),('Faisal','SA','Riyadh'),('Hamad','QA','Doha'),('Aylin','TR','Istanbul'),('Dimitri','GR','Athens'),('Giulia','IT','Rome'),('Lucia','ES','Madrid'),('Joao','PT','Lisbon'),('Sophie','NL','Amsterdam'),('Lars','SE','Stockholm'),('Anna','PL','Warsaw'),('Ivan','UA','Kyiv'),('Priya','IN','Mumbai'),('Arjun','IN','Bangalore'),('Ayesha','PK','Karachi'),('Rahim','BD','Dhaka'),('Mei','CN','Shanghai'),('Yuki','JP','Osaka'),('Minh','VN','Hanoi'),('Siti','ID','Jakarta'),('Juan','PH','Manila'),('Chloe','AU','Sydney'),('Liam','NZ','Auckland'),('Emma','CA','Toronto'),('Diego','MX','Mexico City'),('Valentina','CO','Bogota'),('Mateo','AR','Buenos Aires'),('Camila','CL','Santiago'),('Kwame','GH','Accra'),('Chidi','NG','Lagos'),('Amara','KE','Nairobi'),('Thabo','ZA','Cape Town'),('Selam','ET','Addis Ababa')),
r as (select row_number() over () + 100 as i, n, c, city from p)
insert into profiles(id, display_name, country, city, code)
select ('00000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid, n||' (Demo)', c, city, 'demo'||i from r
on conflict (id) do nothing;

with e(a,b) as (
  select i, i+1 from generate_series(101,139) i
  union all values (101,4),(102,4),(112,1),(113,2),(124,9),(125,3),(131,6),(108,7),(110,8),(117,11),(127,12),(105,103),(120,129),(137,139),(133,104)
), u as (select ('00000000-0000-0000-0000-'||lpad(a::text,12,'0'))::uuid x, ('00000000-0000-0000-0000-'||lpad(b::text,12,'0'))::uuid y from e)
insert into friendships(user_a, user_b) select least(x,y), greatest(x,y) from u
on conflict do nothing;