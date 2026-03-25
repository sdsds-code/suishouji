const express = require('express');
const auth = require('../middlewares/auth');
const { listNotes, createNote, updateNote, deleteNote } = require('../controllers/noteController');

const router = express.Router();

router.get('/', auth, listNotes);
router.post('/', auth, createNote);
router.put('/:id', auth, updateNote);
router.delete('/:id', auth, deleteNote);

module.exports = router;
