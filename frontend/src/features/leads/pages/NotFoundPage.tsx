import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const NotFoundPage = () => {
  return (
    <main className="mx-auto flex min-h-[55vh] max-w-[1440px] flex-col items-start justify-center gap-2.5 px-[clamp(20px,5vw,76px)] py-[25px] max-[680px]:px-[14px]">
      <p className="m-0 text-[10px] font-bold tracking-[1.2px] text-[#7e8781]">PAGE NOT FOUND</p>
      <h1 className="m-0 font-display text-[34px] font-medium">That lead isn’t here.</h1>
      <p className="m-0 text-[13px] text-[#747d77]">
        The page may have moved, or the address may be incorrect.
      </p>
      <Button asChild>
        <Link to="/">Return to leads</Link>
      </Button>
    </main>
  );
};

export default NotFoundPage;
