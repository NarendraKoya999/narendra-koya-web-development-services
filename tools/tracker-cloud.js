// One revision per deal keeps stage changes, document edits and history atomic.
class TrackerStore {
  constructor(db, status) {
    this.db = db;
    this.status = status;
    this.versions = new Map();
    this.pending = new Map();
    this.running = false;
  }

  async load() {
    const membership = await this.db.from('tracker_owner').select('user_id').maybeSingle();
    if (membership.error) throw membership.error;
    if (!membership.data) throw new Error('This account has no tracker access.');
    const clients = [];
    let after = null;
    for (;;) {
      let query = this.db.from('tracker_clients').select('*').order('id').limit(100);
      if (after !== null) query = query.gt('id', after);
      const { data, error } = await query;
      if (error) throw error;
      for (const row of data) {
        this.versions.set(row.id, row.revision);
        clients.push(row.payload);
      }
      if (data.length < 100) return clients;
      after = data[data.length - 1].id;
    }
  }

  queue(id, payload) {
    this.pending.set(id, { payload: structuredClone(payload), revision: crypto.randomUUID() });
    this.status('Saving…');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 400);
  }

  async write(id, change) {
    const previous = this.versions.get(id);
    const rows = () => this.db.from('tracker_clients');
    const row = { id, payload: change.payload, revision: change.revision };
    let result;
    if (change.payload === null) {
      if (!previous) return;
      result = await rows().delete().eq('id', id).eq('revision', previous).select('id');
    } else if (previous) {
      result = await rows().update(row).eq('id', id).eq('revision', previous).select('id');
    } else {
      result = await rows().insert(row).select('id');
    }
    if (result.error && result.error.code !== '23505') throw result.error;
    if (!result.data?.length) {
      const current = await rows().select('revision').eq('id', id).maybeSingle();
      if (current.error) throw current.error;
      if (change.payload === null ? current.data : current.data?.revision !== change.revision)
        throw new Error('Conflicting edit. Export your JSON backup before reloading.');
    }
    if (change.payload === null) this.versions.delete(id);
    else this.versions.set(id, change.revision);
  }

  async flush() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.pending.size) {
        const [id, change] = this.pending.entries().next().value;
        await this.write(id, change);
        if (this.pending.get(id) === change) this.pending.delete(id);
      }
      this.status('Saved');
    } catch (error) {
      this.status('Unsaved · ' + error.message, true);
    } finally {
      this.running = false;
    }
  }
}
