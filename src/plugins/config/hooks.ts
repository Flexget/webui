import { useEffect, useState, useCallback } from 'react';
import YAML from 'yaml';
import { useFlexgetAPI } from 'core/api';
import { Method } from 'utils/fetch';
import { useGlobalInfo } from 'core/status/hooks';
import { atobUTF16, btoaUTF16 } from 'utils/encoding';
import { TaskContainer } from 'plugins/tasks/hooks';
import { useContainer } from 'unstated-next';
import { Schema } from './types';

interface RawConfigResp {
  rawConfig: string;
}

interface MessageResponse {
  message: string;
}

export const useGetConfig = () => {
  const [get, getRequest] = useFlexgetAPI<RawConfigResp>('/server/raw_config');
  const [post, postRequest] = useFlexgetAPI<MessageResponse>('/server/raw_config', Method.Post);
  const [config, setConfig] = useState('');
  const { refresh } = useContainer(TaskContainer);
  const pushInfo = useGlobalInfo();

  useEffect(() => {
    const fn = async () => {
      const resp = await getRequest();
      if (resp.ok) {
        setConfig(atobUTF16(resp.data.rawConfig));
      }
    };

    fn();
  }, [getRequest]);

  const saveConfig = useCallback(
    async (v: string) => {
      const resp = await postRequest({ rawConfig: btoaUTF16(v) });
      if (resp.ok) {
        setConfig(v);
        pushInfo(resp.data.message);
        refresh();
      }
      return resp;
    },
    [postRequest, pushInfo, refresh],
  );

  return [{ config, state: { get, post } }, saveConfig] as const;
};

export const useGetVariables = () => {
  const [get, getRequest] = useFlexgetAPI('/variables');
  const [post, postRequest] = useFlexgetAPI('/variables', Method.Put);
  const [variables, setVariables] = useState('');
  const pushInfo = useGlobalInfo();

  useEffect(() => {
    const fn = async () => {
      const resp = await getRequest();
      if (resp.ok) {
        setVariables(YAML.stringify(resp.data));
      }
    };

    fn();
  }, [getRequest]);

  const saveVariables = useCallback(
    async (v: string) => {
      const resp = await postRequest(YAML.parse(v));
      if (resp.ok) {
        setVariables(v);
        pushInfo('Variables successfully saved');
      }
      return resp;
    },
    [postRequest, pushInfo],
  );

  return [{ variables, state: { get, post } }, saveVariables] as const;
};

interface SchemaResponse {
  schemas: Record<string, any>[];
}

// The bulk /schema listing includes every registered schema (full config,
// each top-level config key, plugin schemas, ...). Which one monaco-yaml
// should actively validate the current editor content against depends on
// what's being edited, so callers pick the active one by uri rather than
// this hook hardcoding it.
export const useGetSchema = () => {
  const [state, getRequest] = useFlexgetAPI<SchemaResponse>('/schema', Method.Get, true);
  const [schemas, setSchemas] = useState<Schema[]>([]);

  useEffect(() => {
    const fn = async () => {
      const resp = await getRequest();
      if (resp.ok) {
        setSchemas(resp.data.schemas.map(schema => ({ uri: schema.id, schema })));
      }
    };
    fn();
  }, [getRequest]);

  return { ...state, schemas };
};

export const withActiveSchema = (schemas: Schema[], uri: string): Schema[] =>
  schemas.map(schema => (schema.uri === uri ? { ...schema, fileMatch: ['*'] } : schema));

// A single task/template's schema (shared by both, since a template is a
// task-shaped config fragment) isn't in the bulk /schema listing above -
// the server only includes unfiltered/no-query schemas there - so it needs
// its own request.
export const useGetItemSchema = () => {
  const [state, getRequest] = useFlexgetAPI<Record<string, any>>(
    '/schema/plugins?interface=task',
    Method.Get,
    true,
  );
  const [schema, setSchema] = useState<Schema>();

  useEffect(() => {
    const fn = async () => {
      const resp = await getRequest();
      if (resp.ok) {
        setSchema({ uri: resp.data.id, fileMatch: ['*'], schema: resp.data });
      }
    };
    fn();
  }, [getRequest]);

  return { ...state, schema };
};
