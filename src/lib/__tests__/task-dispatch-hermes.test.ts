import { describe, expect, it } from 'vitest'
import { buildHermesDispatchSpec, parseHermesChatOutput, resolveDispatchMode } from '@/lib/task-dispatch'

describe('Hermes task dispatch helpers', () => {
  it('prefers Hermes-native dispatch for hermes runtime agents even without OpenClaw gateway', () => {
    expect(resolveDispatchMode({
      runtimeType: 'hermes',
      defaultRuntime: 'openclaw',
      gatewayAvailable: false,
      anthropicApiKeyAvailable: false,
      hermesInstalled: true,
      targetSession: null,
    })).toEqual({ mode: 'hermes' })
  })

  it('uses global default runtime for agents without explicit runtime_type', () => {
    expect(resolveDispatchMode({
      runtimeType: null,
      defaultRuntime: 'hermes',
      gatewayAvailable: true,
      anthropicApiKeyAvailable: false,
      hermesInstalled: true,
      targetSession: null,
    })).toEqual({ mode: 'hermes' })
  })

  it('uses openclaw when global default prefers it and gateway is available', () => {
    expect(resolveDispatchMode({
      runtimeType: null,
      defaultRuntime: 'openclaw',
      gatewayAvailable: true,
      anthropicApiKeyAvailable: false,
      hermesInstalled: true,
      targetSession: null,
    })).toEqual({ mode: 'gateway' })
  })

  it('builds Hermes chat invocation with per-agent profile and resume session', () => {
    expect(buildHermesDispatchSpec({
      agentName: 'dogfood',
      prompt: 'Do the task',
      resumeSession: 'sess_123',
      homeDir: '/Users/pvertenten',
      hermesBin: '/Users/pvertenten/.local/bin/hermes',
      maxTurns: 90,
    })).toEqual({
      hermesHome: '/Users/pvertenten/.hermes/profiles/dogfood',
      command: '/Users/pvertenten/.local/bin/hermes',
      args: ['chat', '-q', 'Do the task', '-Q', '--source', 'tool', '--max-turns', '90', '--resume', 'sess_123'],
    })
  })

  it('parses quiet Hermes CLI output into text and session id', () => {
    expect(parseHermesChatOutput('╭─ ⚕ Hermes ─────────────────────╮\nDone.\n\nsession_id: 20260413_072248_0a1acc\n')).toEqual({
      text: 'Done.',
      sessionId: '20260413_072248_0a1acc',
    })
  })

  it('strips Hermes tool progress lines from final text', () => {
    expect(parseHermesChatOutput('╭─ ⚕ Hermes ─────────────────────╮\n┊ ⚡ mcp_mission 0.0s [error]\n  ┊ ⚡ mcp_mission 0.0s\n\nHERMES_RUNTIME_SMOKE_OK\n\nsession_id: smoke_123\n')).toEqual({
      text: 'HERMES_RUNTIME_SMOKE_OK',
      sessionId: 'smoke_123',
    })
  })
})
