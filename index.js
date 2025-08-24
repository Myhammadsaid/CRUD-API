const http = require('http')
const dotenv = require('dotenv')
const { URL } = require('url')
dotenv.config()

let nextId = 1
let todos = []

const server = http.createServer((req, res) => {
	const { url, method } = req
	const newURL = new URL(url, `http://${req.headers.host}`)
	const path = newURL.pathname.split('/').slice(1)
	const query = newURL.searchParams

	res.setHeader('Content-Type', 'application/json; charset=utf-8')

	if (path[0] === 'todos') {
		if (method === 'GET' && path.length < 2 && !query.get('title')) {
			res.statusCode = 200
			res.end(JSON.stringify({ todos }))
		} else if (method === 'GET' && path.length === 2 && !query.get('title')) {
			const find = todos.find(i => i.id === +path[1])
			if (!find) {
				res.statusCode = 404
				res.end(JSON.stringify({ error: `Продукт с id=${path[1]} не найден` }))
				return
			}
			res.statusCode = 200
			res.end(JSON.stringify({ todo: find }))
		} else if (method === 'GET' && path.length < 2 && query.get('title')) {
			let value = query.get('title')
			const filtered = todos.filter(i =>
				i.title.toLowerCase().includes(value.toLowerCase())
			)
			if (!filtered.length) {
				res.statusCode = 400
				res.end(JSON.stringify({ error: `Продукт с title=${value} не найден` }))
				return
			}
			res.statusCode = 200
			res.end(JSON.stringify({ todos: filtered }))
		} else if (method === 'POST') {
			let data = ''
			req.on('data', chunk => {
				data += chunk
			})

			req.on('end', () => {
				let todo = JSON.parse(data)
				if (typeof todo.title === 'string' && typeof todo.tick === 'boolean') {
					let time = new Date()
					const newTodo = {
						id: nextId++,
						title: todo.title,
						tick: todo.tick,
						time: `${time.getHours()}:${time.getMinutes()}`,
					}
					todos.push(newTodo)
					res.statusCode = 201
					res.end(JSON.stringify({ message: 'Успешно создан', todo: newTodo }))
				} else {
					res.statusCode = 400
					res.end(
						JSON.stringify({
							error: 'Пожалуйста, укажите все данные: title, tick',
						})
					)
				}
			})
		} else if (method === 'PUT' && path.length === 2) {
			let data = ''
			req.on('data', chunk => {
				data += chunk
			})

			req.on('end', () => {
				try {
					let todo = JSON.parse(data)
					let index = todos.findIndex(i => i.id === +path[1])
					if (index === -1) {
						res.statusCode = 404
						res.end(
							JSON.stringify({ error: `Продукт с id=${path[1]} не найден` })
						)
						return
					}
					const oldTodo = todos[index]
					const newTodo = {
						...oldTodo,
						title: typeof todo.title === 'string' ? todo.title : oldTodo.title,
						tick: typeof todo.tick === 'boolean' ? todo.tick : oldTodo.tick,
					}
					todos[index] = newTodo
					res.statusCode = 200
					res.end(JSON.stringify({ message: 'Успешно изменен', todo: newTodo }))
				} catch (error) {
					res.statusCode = 400
					res.end(
						JSON.stringify({
							error: 'Ошибка: данные должны быть в формате JSON',
						})
					)
				}
			})
		} else if (method === 'DELETE' && path.length === 2) {
			const todo = todos.find(i => i.id === +path[1])
			if (!todo) {
				res.statusCode = 404
				res.end(JSON.stringify({ error: `Продукт с id=${path[1]} не найден` }))
				return
			}
			const filtered = todos.filter(i => i.id !== +path[1])
			todos = filtered
			res.statusCode = 200
			res.end(JSON.stringify({ message: 'Успешно удален', todo }))
		} else {
			res.statusCode = 405
			res.end(JSON.stringify('Метод не поддерживаеться'))
		}
	} else {
		res.statusCode = 404
		res.end(JSON.stringify({ error: '404 Not Found' }))
		return
	}
})

const PORT = process.env.PORT

server.listen(PORT, () => {
	console.log(`Сервер работает на http://localhost:${PORT}`)
})
