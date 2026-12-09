import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { extractEmbeddedHostBody, verifyHostBundle } from '../src/host/bundle-integrity.ts'

// @ts-expect-error Build scripts intentionally stay standalone JavaScript.
import { buildHost } from '../scripts/host-build.mjs'

const CLIENT_FOOTER = /return module\.exports; \} \}\);(?:\r?\n\/\/# sourceMappingURL=[^\r\n]+)?\s*$/

const require = createRequire(import.meta.url)
const { Context } = require('@deepseek-ai/cordis') as typeof import('@deepseek-ai/cordis')
const slots = require('@deepseek-ai/dsh-client-ui-slots')

const platform = (id: string): unknown => {
  if (id === '@deepseek-ai/cordis') return { ...require(id) }
  if (id === '@deepseek-ai/dsh-client-ui-slots') return slots
  if (id === 'react') return {
    Component: class {},
    createContext: () => ({}),
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
    useSyncExternalStore: (_sub: unknown, get: () => unknown) => get(),
  }
  if (id === 'react/jsx-runtime') return { jsx: (type: unknown, props: unknown) => ({ type, props }), jsxs: (type: unknown, props: unknown) => ({ type, props }) }
  if (id === 'react-dom' || id === 'react-dom/client') return {}
  if (id === '@deepseek-ai/dsh-client-ui-primitives') return {}
  return require(id)
}

function moduleExports(source: string, globals: Record<string, unknown> = {}): Record<string, any> {
  let registration: { factory: (require: (id: string) => unknown) => Record<string, any> } | undefined
  runInNewContext(source, {
    console, setTimeout, clearTimeout, URL, queueMicrotask, ...globals,
    window: { innerWidth: 1440, innerHeight: 900, __ModuleLoader__: { load: (value: typeof registration) => { registration = value } } },
  })
  if (registration === undefined) throw new Error('No client module registration')
  return registration.factory(platform)
}

const renderer = moduleExports(readFileSync(new URL('../node_modules/@deepseek-ai/dsh-client-ui-renderer/lib/client.js', import.meta.url), 'utf8'))

describe('production and dev build output', () => {
  it('omits inline sourcemap and minifies host body in production while keeping it in dev', async () => {
    const prod = await buildHost({ write: false })
    const dev = await buildHost({ write: false, dev: true })

    const prodText = prod.outputFiles.find((file: { path: string }) => file.path.endsWith('index.js')).text as string
    const devText = dev.outputFiles.find((file: { path: string }) => file.path.endsWith('index.js')).text as string

    expect(prodText.length).toBeGreaterThan(1000)
    expect(() => verifyHostBundle(prodText)).not.toThrow()
    expect(() => verifyHostBundle(devText)).not.toThrow()

    const prodBody = extractEmbeddedHostBody(prodText)
    const devBody = extractEmbeddedHostBody(devText)
    expect(prodBody).toBeDefined()
    expect(devBody).toBeDefined()

    expect(prodText).not.toContain('sourceMappingURL=data:')
    expect(prodBody).not.toContain('sourceMappingURL=data:')
    expect(devBody).toContain('sourceMappingURL=data:')
    expect(prodText.length).toBeLessThan(devText.length)
  })

  it('builds minified lib/client.js with valid closure markers and preserved RenderBoundary name', async () => {
    const clientSource = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
    expect(clientSource.length).toBeGreaterThan(1000)
    expect(clientSource.trimStart().startsWith('window.__ModuleLoader__.load(')).toBe(true)
    expect(CLIENT_FOOTER.test(clientSource)).toBe(true)

    const ctx = new Context()
    const styles: unknown[] = []
    const document = {
      createElement: () => {
        const element = { dataset: {}, textContent: '', remove: () => { const index = styles.indexOf(element); if (index >= 0) styles.splice(index, 1) } }
        return element
      },
      head: { appendChild: (element: unknown) => { styles.push(element) } },
    }
    const locale = { register: () => () => {} }
    const setup = ctx.plugin({ apply(ctx) { new renderer.SlotRegistry(ctx); ctx.reflect.provide('locale', locale) } })
    await setup.await()
    const registry = ctx.get('slots') as any
    registry.register({ name: 'root', children: {
      'shell.overlay': { kind: 'list', scope: 'root' },
      'conversation.input.overlay': { kind: 'list', scope: 'root' },
    } }, () => null)

    const plugin = moduleExports(clientSource, { document, EventSource: class { close() {} } })
    const fiber = ctx.plugin(plugin as any).ctx.fiber
    try {
      await fiber.await()
      const removeWhale = registry.register({ name: 'shell.overlay', id: 'whale', children: {
        'whale.panels': { kind: 'single', scope: 'root' },
      } }, () => null)
      for (let n = 0; n < 12; n++) await Promise.resolve()
      const entries = registry.entries('whale.panels')
      expect(entries).toHaveLength(1)
      const rendered = entries[0].component({ t: (key: string) => key })
      expect(rendered.type?.name).toBe('RenderBoundary')
      await fiber.dispose()
      removeWhale()
    } finally {
      await ctx.fiber.dispose()
    }
  })
})
