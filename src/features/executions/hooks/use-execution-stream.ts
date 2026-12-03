import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/api/endpoints';
import type { ExecutionDetail, StreamEvent } from '@/api/types';
import { executionKeys } from '../queries';

export type StreamState = 'connecting' | 'live' | 'reconnecting' | 'closed';

/**
 * Subscribes to live updates for an execution and applies them to the React
 * Query cache, so every component reading `useExecution(id)` stays current.
 *
 * The server sends a full snapshot on every (re)connect, so nothing is lost
 * if the connection drops.
 */
export function useExecutionStream(id: number, enabled: boolean): StreamState {
  const queryClient = useQueryClient();
  // Tagged with the id so a stale state never shows for a new execution.
  const [status, setStatus] = useState<{ id: number; state: StreamState }>();

  useEffect(() => {
    if (!enabled) return;
    const key = executionKeys.detail(id);
    const source = new EventSource(api.executions.streamUrl(id));
    const setState = (state: StreamState) => setStatus({ id, state });

    const patch = (update: (current: ExecutionDetail) => ExecutionDetail) =>
      queryClient.setQueryData<ExecutionDetail>(key, (current) =>
        current ? update(current) : current,
      );

    source.onopen = () => setState('live');
    source.onerror = () => setState('reconnecting');
    source.onmessage = (message: MessageEvent<string>) => {
      let event: StreamEvent;
      try {
        event = JSON.parse(message.data) as StreamEvent;
      } catch {
        return;
      }
      setState('live');

      switch (event.type) {
        case 'snapshot':
          patch((current) => ({ ...current, ...event.execution }));
          break;
        case 'agent':
          patch((current) => ({
            ...current,
            agents: current.agents.map((step) =>
              step.agent_id === event.agentId
                ? {
                    ...step,
                    status: event.status,
                    output: event.output ?? step.output,
                    ...(event.usage
                      ? {
                          model: event.usage.model,
                          prompt_tokens: event.usage.promptTokens,
                          completion_tokens: event.usage.completionTokens,
                          cost_usd: event.usage.costUsd,
                        }
                      : {}),
                    start_time:
                      event.status === 'running' ||
                      event.status === 'awaiting_approval'
                        ? (step.start_time ?? new Date().toISOString())
                        : step.start_time,
                    end_time: ['completed', 'failed', 'rejected'].includes(
                      event.status,
                    )
                      ? new Date().toISOString()
                      : step.end_time,
                  }
                : step,
            ),
          }));
          break;
        case 'execution':
          patch((current) => ({
            ...current,
            status: event.status,
            error: event.error ?? current.error,
          }));
          // Terminal transitions also update steps (e.g. skipped) and
          // timestamps; fetch the authoritative record.
          void queryClient.invalidateQueries({ queryKey: key });
          void queryClient.invalidateQueries({
            queryKey: ['executions', 'list'],
          });
          void queryClient.invalidateQueries({ queryKey: ['analytics'] });
          break;
      }
    };

    return () => source.close();
  }, [id, enabled, queryClient]);

  if (!enabled) return 'closed';
  return status?.id === id ? status.state : 'connecting';
}
