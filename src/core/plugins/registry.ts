import { PluginEvent, Plugin, PluginMap, SubscribeHandler } from './types';

enum Events {
  RegisterPlugin = 'register',
  UnregisterPlugin = 'unregister',
  Update = 'update',
}

export class PluginRegistry {
  _plugins: Record<string, Plugin> = {};

  constructor() {
    document.addEventListener(
      Events.RegisterPlugin,
      ((e: CustomEvent<PluginEvent>) => {
        this.registerPlugin(e.detail.path, e.detail.plugin);
      }) as EventListener,
    );
  }

  get plugins() {
    return this._plugins;
  }

  set plugins(plugins: PluginMap) {
    this._plugins = plugins;
    document.dispatchEvent(new CustomEvent(Events.Update, { detail: plugins }));
  }

  registerPlugin(path: string, plugin: Plugin) {
    if (!path) {
      throw Error('Plugin requires path');
    }

    if (!plugin.displayName || !plugin.icon) {
      throw Error('Plugin requires displayName and icon');
    }

    this.plugins = { ...this.plugins, [path]: plugin };
  }
}

const registry = new PluginRegistry();

export const subscribe = (fn: SubscribeHandler) => {
  const handler = (e: CustomEvent<PluginMap>) => {
    fn(e.detail);
  };

  // Make an inital call incase all plugins have already been registered
  fn(registry.plugins);
  document.addEventListener(Events.Update, handler as EventListener);
  return () => document.removeEventListener(Events.Update, handler as EventListener);
};

export const registerPlugin = (path: string, plugin: Plugin) => {
  const event = new CustomEvent<PluginEvent>(Events.RegisterPlugin, {
    detail: {
      path,
      plugin,
    },
  });
  document.dispatchEvent(event);
};

window.registerFlexgetPlugin = registerPlugin;
window.subscribeFlexgetPlugins = subscribe;
