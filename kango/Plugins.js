const fs = require('fs/promises');
const path = require('path');

class PluginManager {
  constructor(directory) {
    this.directory = directory;
    this.pluginCache = new Map();
  }

  async loadPlugins() {
    try {
        console.log("[❄KANGO-XMD❄ ] Loading plugins...");
        const pluginFiles = await this.getPluginFiles(this.directory);

        for (const filePath of pluginFiles) {
            if (!this.pluginCache.has(filePath)) {
                await this.loadPlugin(filePath);
            }
        }

        console.log("[❄KANGO-XMD❄] Plugins loaded successfully.");
    } catch (error) {
        console.error("[❄KANGO-XMD❄] Error loading plugins:", error);
    }
}

  async getPluginFiles(directory) {
    const pluginFiles = [];

    const walk = async (currentDirectory) => {
      const entries = await fs.readdir(currentDirectory, { withFileTypes: true });
      entries.sort((a, b) => a.name.localeCompare(b.name));

      for (const entry of entries) {
        const fullPath = path.join(currentDirectory, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
          pluginFiles.push(fullPath);
        }
      }
    };

    await walk(directory);
    return pluginFiles;
  }

  async loadPlugin(filePath) {
    try {
      const plugins = require(filePath);

      if (Array.isArray(plugins)) {
        const validPlugins = plugins.filter(plugin => plugin && plugin.command && typeof plugin.operate === 'function');
        if (validPlugins.length > 0) {
          this.pluginCache.set(filePath, validPlugins);
          return true;
        } else {
          console.warn(`No valid plugins found in: ${filePath}`);
          return false;
        }
      } else {
        console.warn(`Plugin file does not export an array in: ${filePath}`);
        return false;
      }
    } catch (error) {
      console.error(`Error loading plugin (${filePath}):`, error);
      return false;
    }
  }

  async unloadPlugin(filePath) {
    for (const [key, plugin] of this.pluginCache.entries()) {
      if (key.startsWith(filePath)) {
        try {
          if (typeof plugin.cleanup === 'function') {
            await plugin.cleanup();
          }

          delete require.cache[require.resolve(filePath)];
          this.pluginCache.delete(key);
          console.log(`Plugin unloaded: ${filePath}`);
        } catch (error) {
          console.error(`Error unloading plugin (${filePath}):`, error);
        }
      }
    }
  }

  async unloadAllPlugins() {
    for (const filePath of this.pluginCache.keys()) {
      await this.unloadPlugin(filePath.split(':')[0]);
    }
  }

  async reloadPlugin(filePath) {
    await this.unloadPlugin(filePath);
    await this.loadPlugin(filePath);
  }

  async executePlugin(globalContext, command) {
    for (const [key, pluginArray] of this.pluginCache.entries()) {
      for (const plugin of pluginArray) {
        try {
          if (plugin.command.includes(command)) {
            console.log(`[KANGO-DISPATCH] matched=${command} plugin=${plugin.command.join(',')}`);
            await plugin.operate(globalContext);
            return true;
          }
        } catch (error) {
          console.error(`Error executing plugin (${plugin.command}):`, error);
        }
      }
    }
    console.log(`[KANGO-DISPATCH] no-plugin-match=${command}`);
    return false;
  }
}

module.exports = PluginManager;