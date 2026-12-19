import { Button } from '@nextui-org/button';
import { Card, CardBody } from '@nextui-org/card';

export type PaidOffer = {
  buttonLabel: string;
  whatsappHref: string;
  detailsHref: string;
};

interface PaidBookingCtaProps {
  heading: string;
  intro: string;
  offers: PaidOffer[];
}

export const PaidBookingCta = ({
  heading,
  intro,
  offers
}: PaidBookingCtaProps) => {
  return (
    <Card className='mt-10 print:hidden' shadow='sm'>
      <CardBody className='gap-5 p-6'>
        <div>
          <h2 className='text-2xl font-semibold'>{heading}</h2>
          <p className='mt-2 text-default-600'>{intro}</p>
        </div>
        <div className='flex flex-col gap-4'>
          {offers.map((offer) => (
            <div key={offer.whatsappHref} className='flex flex-col gap-1'>
              <Button
                as='a'
                href={offer.whatsappHref}
                target='_blank'
                rel='noopener noreferrer'
                color='primary'
                size='lg'
                className='h-auto min-h-12 whitespace-normal py-3 text-center'
              >
                {offer.buttonLabel}
              </Button>
              <a
                href={offer.detailsHref}
                target='_blank'
                rel='noopener noreferrer'
                className='text-small text-default-500 underline'
              >
                Full details
              </a>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
};
