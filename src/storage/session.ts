/**
 * "Restaurar último estado": a config ativa de cada estúdio é salva sozinha
 * (debounce de 500 ms) e restaurada na abertura. Ver ARQUITETURA.md §7.
 */
import { useEffect, useRef, useState } from 'react';
import { readSession, writeSession } from './db';

export const SESSION_DEBOUNCE_MS = 500;

// A leitura é memoizada por estúdio: montar, desmontar e montar de novo
// (StrictMode, troca de aba) não pode devolver um valor diferente nem sobrescrever
// a config com o padrão antes de restaurar.
const pending = new Map<string, Promise<unknown | null>>();

function readOnce(studio: 'card' | 'seal'): Promise<unknown | null> {
  let p = pending.get(studio);
  if (!p) {
    p = readSession<unknown>(studio).catch(() => null);
    pending.set(studio, p);
  }
  return p;
}

/** Exposto para os testes e para o botão de reset. */
export function forgetSession(studio: 'card' | 'seal'): void {
  pending.delete(studio);
}

interface Options<T> {
  studio: 'card' | 'seal';
  config: T;
  apply: (config: T) => void;
  migrate: (raw: unknown) => T;
}

export function useStudioSession<T>({ studio, config, apply, migrate }: Options<T>): void {
  const [ready, setReady] = useState(false);
  const applyRef = useRef(apply);
  applyRef.current = apply;

  useEffect(() => {
    let alive = true;
    readOnce(studio).then((raw) => {
      if (raw != null) applyRef.current(migrate(raw));
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [studio, migrate]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      void writeSession(studio, config);
    }, SESSION_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [ready, studio, config]);
}
