import { handleApiRequest } from './apiRouter.js'

export function vitePluginApi() {
  return {
    name: 'vite-plugin-biocheck-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url && req.url.startsWith('/api')) {
          try {
            await handleApiRequest(req, res)
          } catch (err) {
            console.error('Error no capturado en plugin API:', err)
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err.message }))
          }
        } else {
          next()
        }
      })
    },
  }
}
