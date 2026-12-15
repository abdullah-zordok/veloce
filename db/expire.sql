delete from labs_veloce.workspaces where expires_at<=now();
delete from labs_veloce.rate_limits where created_at < now()-interval '1 hour';
