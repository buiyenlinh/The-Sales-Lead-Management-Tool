import { useState } from 'react';
import { ArrowDownLeft, UserRound } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import type { ApiConnectionState } from '@/features/leads/types';
import { cn } from '@/lib/utils';

export type AppOutletContext = {
  setApiConnectionState: (state: ApiConnectionState) => void;
};

const AppLayout = () => {
  const [apiState, setApiState] = useState<ApiConnectionState>('connecting');

  return (
    <div className="min-h-screen bg-canvas bg-[repeating-linear-gradient(0deg,transparent,transparent_31px,rgba(47,69,58,.025)_32px)]">
      <header className="flex h-[66px] items-center border-b border-line bg-white/80 px-[clamp(20px,5vw,76px)] max-[680px]:h-[58px] max-[680px]:px-[17px]">
        <Link className="inline-flex items-center gap-2.5" to="/" aria-label="Lead Desk home">
          <span className="grid size-[30px] place-items-center rounded-[9px_9px_9px_3px] bg-green text-white">
            <ArrowDownLeft size={18} strokeWidth={2.5} />
          </span>
          <span className="text-[17px] font-bold">
            lead<span className="text-green">desk</span>
          </span>
        </Link>
        <div className="mx-[19px] h-[22px] w-px bg-line max-[680px]:hidden" />
        <span className="text-[10px] font-bold tracking-[1.2px] text-[#7e8781] max-[680px]:hidden">
          LEADS WORKSPACE
        </span>
        <div className="ml-auto flex items-center gap-[18px] max-[680px]:gap-[11px]">
          <span className="inline-flex items-center gap-2 text-xs text-[#67736b] max-[680px]:text-[10px]">
            <span
              className={cn(
                'size-[7px] rounded-full',
                apiState === 'offline' && 'bg-orange shadow-[0_0_0_3px_#fbede6]',
                apiState === 'connecting' && 'bg-amber shadow-[0_0_0_3px_#f6f0e3]',
                apiState === 'connected' && 'bg-[#5a9a72] shadow-[0_0_0_3px_#e6f0e8]',
              )}
            />
            {apiState === 'connecting'
              ? 'Connecting...'
              : apiState === 'offline'
                ? 'API unavailable'
                : 'API connected'}
          </span>
          <div
            className="grid size-8 place-items-center rounded-full border border-[#e2e6df] bg-[#f7f8f4] text-[#52635a]"
            aria-label="Leads workspace"
          >
            <UserRound size={17} />
          </div>
        </div>
      </header>
      <Outlet context={{ setApiConnectionState: setApiState } satisfies AppOutletContext} />
    </div>
  );
};

export default AppLayout;
