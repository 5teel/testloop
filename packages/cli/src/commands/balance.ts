import { TestloopClient } from '@5teel/testloop-sdk';
import { loadConfig, loadToken } from '../config';

export async function balanceCommand(options: { history?: boolean }) {
  const config = loadConfig();
  const token = loadToken();

  if (!token) {
    console.error('❌ Not logged in. Run: testloop init');
    process.exit(1);
  }

  const client = new TestloopClient({
    baseUrl: config.apiUrl,
    token,
  });

  try {
    const balance = await client.getMinuteBalance();

    console.log('\n💰 Minute Balance\n');
    console.log(`Available: ${balance.available} minutes`);
    console.log(`Escrowed: ${balance.escrowed} minutes`);
    console.log(`Total: ${balance.total} minutes\n`);

    if (options.history) {
      const ledger = await client.getMinuteLedger({ limit: 10 });

      if (ledger.entries.length === 0) {
        console.log('No transaction history yet.\n');
        return;
      }

      console.log('Recent Transactions:\n');
      ledger.entries.forEach(entry => {
        const sign = entry.amount >= 0 ? '+' : '';
        const type = entry.type.replace('_', ' ');
        console.log(`  ${sign}${entry.amount} minutes - ${type}`);
        if (entry.description) {
          console.log(`    ${entry.description}`);
        }
        console.log(`    Balance: ${entry.balance} minutes`);
        console.log('');
      });
    }
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.error('❌ Failed to fetch balance:', error.message);
    process.exit(1);
  }
}
