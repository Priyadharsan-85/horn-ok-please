-- Handy questions for the SQL Editor.

-- All players, most recent first
select u.email, p.name, p.level, p.save->'stats' as totals, p.created_at, p.updated_at as last_played
from public.players p join auth.users u on u.id = p.id order by p.updated_at desc;

-- Which levels are too hard?
select level, count(*) as tries, round(100.0 * avg(won::int)) as win_percent, round(avg(seconds)) as avg_seconds
from public.plays group by level order by level;

-- Where do players stop?
select level, count(*) as players from public.players group by level order by level;
