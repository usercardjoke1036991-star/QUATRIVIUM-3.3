export function historyJournalSuffix(input: {
  chainId: number;
  contract: string;
  address: string;
}): string {
  const contract = String(input.contract || '').toLowerCase();
  const address = String(input.address || '').toLowerCase();
  return `live_${Number(input.chainId) || 0}_${contract}_${address}`;
}

export function movementBelongsToWorld(item: { world?: string }): boolean {
  return item.world === 'live';
}
