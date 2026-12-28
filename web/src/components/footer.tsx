import { Link as NextUILink } from '@nextui-org/link';
import { Link } from '../navigation';

import { Logo } from '@/components/icons';
import { practitioner } from '@/config/consent';
import { siteConfig } from '@/config/site';

interface FooterProps {
  footerLinks: {
    label: string;
    href: string;
  }[];
}

export default function Footer({ footerLinks }: FooterProps) {
  const year = new Date().getFullYear();
  return (
    <footer className='container mx-auto max-w-7xl py-24 px-12'>
      <div className='container mx-auto flex justify-between'>
        <div className='w-1/2'>
          <span className='text-center'>
            <Logo />
          </span>
        </div>
        <div className='w-1/2 flex justify-end items-center'>
          <NextUILink
            isExternal
            href={siteConfig.links.practice}
            className='text-default-500'
          >
            drelijah.org
          </NextUILink>
        </div>
      </div>

      <div className='w-full flex justify-center mt-12'>
        <ul className='flex flex-wrap justify-center gap-y-2 mt-3 text-sm font-medium text-gray-500 dark:text-gray-400 sm:mt-0'>
          {footerLinks.map((item, index) => (
            <li key={index}>
              {item.href.startsWith('https://') ? (
                <a
                  href={item.href}
                  target='_blank'
                  rel='noopener'
                  className='hover:underline me-4 md:me-6'
                >
                  {item.label}
                </a>
              ) : (
                <Link href={item.href} className='hover:underline me-4 md:me-6'>
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className='flex text-sm text-gray-500 sm:ml-4 sm:pl-4 sm:py-2 mt-14 justify-center'>
        © {year} {siteConfig.creator}. Built on the open-source&nbsp;
        <NextUILink
          isExternal
          size='sm'
          href={siteConfig.links.upstream}
          className='text-gray-500'
        >
          bigfive-web
        </NextUILink>
        &nbsp;project.
      </div>

      <div className='mt-4 text-center'>
        <p className='text-sm font-semibold text-gray-600 dark:text-gray-300'>
          Dr Elijah Ting
        </p>
        <p className='text-sm italic text-gray-500'>
          {practitioner.degreeLine}
        </p>
        <p className='text-sm text-gray-500 mt-2'>
          East Bridge University, a private university in Paris.
        </p>
      </div>
    </footer>
  );
}
