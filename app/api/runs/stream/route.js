import { spawn } from 'node:child_process';
import path from 'node:path';
import { replayEvents, worldModelSummary } from '@/lib/replays';
import { validateRunRequest } from '@/lib/scenarios';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const encoder = new TextEncoder();
const frame = (event) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`);

function replayStream(request) {
  const events = replayEvents(request.scenarioId, request.debateRounds, worldModelSummary(request.constraints));
  let cancelled = false;
  return new ReadableStream({
    async start(controller) {
      for (const event of events) {
        if (cancelled || controller.desiredSize === null) break;
        controller.enqueue(frame(event));
        await new Promise((resolve) => setTimeout(resolve, event.type === 'progress_log' ? 420 : 680));
      }
      if (!cancelled) try { controller.close(); } catch { /* client disconnected */ }
    },
    cancel() { cancelled = true; },
  });
}

function liveStream(request, signal) {
  let child;
  let closed = false;
  let sawTerminalError = false;
  return new ReadableStream({
    start(controller) {
      if (!process.env.PROJECT_ID) {
        controller.enqueue(frame({ type: 'error', code: 'missing_configuration', message: 'Live mode requires PROJECT_ID and Google Application Default Credentials.' }));
        controller.close();
        return;
      }
      const soisPath = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.SOIS_PATH ?? '../sois');
      const adapterPath = path.join(/* turbopackIgnore: true */ process.cwd(), 'scripts', 'sois_stream.py');
      const python = process.env.SOIS_PYTHON ?? 'python3';
      child = spawn(python, [adapterPath], {
        cwd: soisPath,
        env: { ...process.env, SOIS_PATH: soisPath },
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
      });
      child.stdin.end(JSON.stringify(request));
      let stdoutBuffer = '';
      let stderr = '';
      const abort = () => child && !child.killed && child.kill('SIGTERM');
      signal.addEventListener('abort', abort, { once: true });

      child.stdout.on('data', (chunk) => {
        stdoutBuffer += chunk.toString();
        const lines = stdoutBuffer.split('\n');
        stdoutBuffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            if (event.type === 'error') sawTerminalError = true;
            controller.enqueue(frame(event));
          }
          catch { controller.enqueue(frame({ type: 'error', code: 'malformed_adapter_output', message: 'The SOIS adapter emitted malformed output.' })); }
        }
      });
      child.stderr.on('data', (chunk) => { stderr = `${stderr}${chunk}`.slice(-6000); });
      child.on('error', (error) => {
        if (closed) return;
        closed = true;
        controller.enqueue(frame({ type: 'error', code: error.code === 'ENOENT' ? 'python_not_found' : 'subprocess_error', message: error.message }));
        controller.close();
      });
      child.on('close', (code, closeSignal) => {
        if (closed) return;
        closed = true;
        signal.removeEventListener('abort', abort);
        if (code && !signal.aborted && !sawTerminalError) {
          const quota = /429|RESOURCE_EXHAUSTED/.test(stderr);
          controller.enqueue(frame({ type: 'error', code: quota ? 'quota_exhausted' : 'subprocess_exit', message: quota ? 'Vertex AI quota was exhausted. Wait and retry, or use Replay mode.' : `SOIS exited with code ${code}. ${stderr.split('\n').filter(Boolean).at(-1) ?? ''}` }));
        } else if (closeSignal && !signal.aborted) {
          controller.enqueue(frame({ type: 'error', code: 'cancelled', message: `SOIS stopped with signal ${closeSignal}.` }));
        }
        try { controller.close(); } catch { /* client disconnected */ }
      });
    },
    cancel() { closed = true; if (child && !child.killed) child.kill('SIGTERM'); },
  });
}

export async function POST(httpRequest) {
  let input;
  try { input = await httpRequest.json(); }
  catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  let request;
  try { request = validateRunRequest(input); }
  catch (error) { return Response.json({ error: error.message }, { status: 400 }); }
  const stream = request.mode === 'replay' ? replayStream(request) : liveStream(request, httpRequest.signal);
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
