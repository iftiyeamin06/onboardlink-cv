import { hasDb } from '../config/db.js';

export function home(req, res) {
  res.render('home', { title: 'OnboardLink' });
}

export function health(req, res) {
  res.json({ status: 'ok', db: hasDb() ? 'postgres' : 'seed-fixture' });
}
