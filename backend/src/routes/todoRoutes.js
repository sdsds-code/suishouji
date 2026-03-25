const express = require('express');
const auth = require('../middlewares/auth');
const { listTodos, createTodo, updateTodo, deleteTodo, addReminder } = require('../controllers/todoController');

const router = express.Router();

router.get('/', auth, listTodos);
router.post('/', auth, createTodo);
router.put('/:id', auth, updateTodo);
router.delete('/:id', auth, deleteTodo);
router.post('/:id/reminders', auth, addReminder);

module.exports = router;
