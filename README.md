# Practice 9

Mini REST API built with pure Node.js, without frameworks. The API reads items from `data.json` and writes changes back to the same file.

## Completed Exercises

- `9.1` - list all resources: `GET /items`
- `9.2` - get one resource by `id`: `GET /items/:id`
- `9.3` - create a new resource: `POST /items`
- `9.4` - update an existing resource: `PUT /items/:id`
- `9.5` - delete a resource: `DELETE /items/:id`

The API also supports the `/api/items` prefix, for example `GET /api/items/1`.

## Run

```bash
npm start
```


Exercise solution files are available in the `solutions` directory:

```bash
node solutions/rest_list.js 3000
node solutions/rest_get_by_id.js 3000
node solutions/rest_create.js 3000
node solutions/rest_update.js 3000
node solutions/rest_delete.js 3000
```

## Request Examples

```bash
curl http://localhost:3000/items
curl http://localhost:3000/items/1
curl -X POST http://localhost:3000/items \
  -H "Content-Type: application/json" \
  -d '{"name":"New item"}'
curl -X PUT http://localhost:3000/items/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated item"}'
curl -X DELETE http://localhost:3000/items/1
```

## Verify With eu-node-basics

Use these paths when the workshop verifier asks for a solution file:

```bash
solutions/rest_list.js
solutions/rest_get_by_id.js
solutions/rest_create.js
solutions/rest_update.js
solutions/rest_delete.js
```

