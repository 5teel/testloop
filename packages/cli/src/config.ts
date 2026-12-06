import fs from 'fs';
import path from 'path';
import os from 'os';

export interface TestloopConfig {
  projectId?: string;
  apiUrl?: string;
  spendingLimits?: {
    maxMinutesPerTest?: number;
    requireApprovalAbove?: number;
  };
  editor?: {
    type: 'cursor' | 'claude' | 'windsurf' | 'other';
    mcpConfigPath?: string;
  };
}

export interface EditorConfig {
  type: 'cursor' | 'claude' | 'windsurf' | 'other';
  mcpConfigPath: string;
  mcpConfig: Record<string, unknown>;
}

export function detectEditor(): EditorConfig | null {
  const homeDir = os.homedir();
  
  const cursorPath = path.join(homeDir, '.cursor', 'mcp.json');
  if (fs.existsSync(cursorPath)) {
    return {
      type: 'cursor',
      mcpConfigPath: cursorPath,
      mcpConfig: fs.existsSync(cursorPath)
        ? JSON.parse(fs.readFileSync(cursorPath, 'utf-8'))
        : { mcpServers: {} },
    };
  }

  const claudePath = path.join(homeDir, '.config', 'claude', 'claude_desktop_config.json');
  if (fs.existsSync(claudePath)) {
    return {
      type: 'claude',
      mcpConfigPath: claudePath,
      mcpConfig: JSON.parse(fs.readFileSync(claudePath, 'utf-8')),
    };
  }

  const windsurfPath = path.join(homeDir, '.windsurf', 'mcp.json');
  if (fs.existsSync(windsurfPath)) {
    return {
      type: 'windsurf',
      mcpConfigPath: windsurfPath,
      mcpConfig: JSON.parse(fs.readFileSync(windsurfPath, 'utf-8')),
    };
  }

  return null;
}

export function loadConfig(): TestloopConfig {
  const configPath = path.join(process.cwd(), 'testloop.config.json');
  if (!fs.existsSync(configPath)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

export function saveConfig(config: TestloopConfig): void {
  const configPath = path.join(process.cwd(), 'testloop.config.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

export function getKeyPath(): string {
  const keyDir = path.join(os.homedir(), '.testloop');
  if (!fs.existsSync(keyDir)) {
    fs.mkdirSync(keyDir, { recursive: true });
  }
  return path.join(keyDir, 'credentials.key');
}

export function saveToken(token: string): void {
  const keyPath = getKeyPath();
  fs.writeFileSync(keyPath, token, { mode: 0o600 });
}

export function loadToken(): string | null {
  const keyPath = getKeyPath();
  if (!fs.existsSync(keyPath)) {
    return null;
  }
  return fs.readFileSync(keyPath, 'utf-8').trim();
}

export function registerMcpServer(editorConfig: EditorConfig): void {
  const mcpEntry = {
    command: 'node',
    args: [path.join(__dirname, '../../mcp-server/dist/index.js')],
    env: {
      TESTLOOP_TOKEN: loadToken() || '',
    },
  };

  if (editorConfig.type === 'cursor' || editorConfig.type === 'windsurf') {
    const config = editorConfig.mcpConfig as { mcpServers?: Record<string, unknown> };
    if (!config.mcpServers) {
      config.mcpServers = {};
    }
    config.mcpServers.testloop = mcpEntry;
  } else if (editorConfig.type === 'claude') {
    const config = editorConfig.mcpConfig as { mcpServers?: Record<string, unknown> };
    if (!config.mcpServers) {
      config.mcpServers = {};
    }
    config.mcpServers.testloop = mcpEntry;
  }

  fs.writeFileSync(
    editorConfig.mcpConfigPath,
    JSON.stringify(editorConfig.mcpConfig, null, 2)
  );
}
