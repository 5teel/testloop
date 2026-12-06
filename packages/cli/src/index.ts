#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { statusCommand } from './commands/status';
import { balanceCommand } from './commands/balance';
import { requestCommand } from './commands/request';
import { feedbackCommand } from './commands/feedback';

const program = new Command();

program
  .name('testloop')
  .description('Testloop CLI - Peer app testing for vibe coders')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize Testloop in this project')
  .option('--api-url <url>', 'API base URL')
  .action(initCommand);

program
  .command('status')
  .description('Show project status and minute balance')
  .action(statusCommand);

program
  .command('balance')
  .description('Show minute balance and transaction history')
  .option('--history', 'Show transaction history')
  .action(balanceCommand);

program
  .command('request')
  .description('Create a new test request')
  .action(requestCommand);

program
  .command('feedback')
  .description('List feedback for a test request')
  .option('--test-id <id>', 'Test request ID')
  .action(feedbackCommand);

program.parse();
