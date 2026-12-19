import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, type DefaultValues } from 'react-hook-form'
import { NAKSHATRAS } from '../lib/nakshatras'
import {
  latestOfferingIsoDate,
  orderDetailsSchema,
  todayIsoDate,
  type OrderDetails,
  type OrderDetailsInput,
} from '../lib/orderDetails'
import FormField from './FormField'

interface OrderFormProps {
  onSubmit: (details: OrderDetails) => void
  isSubmitting: boolean
  submitError: string | null
}

const emptyDetails: DefaultValues<OrderDetailsInput> = {
  devoteeName: '',
  phone: '',
  offeringDate: '',
}

function inputClassName(hasError: boolean): string {
  const border = hasError ? 'border-red-700' : 'border-stone-300'
  return `w-full rounded border bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-orange-800 ${border}`
}

export default function OrderForm({ onSubmit, isSubmitting, submitError }: OrderFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrderDetailsInput, unknown, OrderDetails>({
    resolver: zodResolver(orderDetailsSchema),
    mode: 'onTouched',
    defaultValues: emptyDetails,
  })

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} aria-labelledby="order-form-heading" className="space-y-4">
      <h2 id="order-form-heading" className="text-xl font-semibold">
        Devotee details
      </h2>
      <FormField id="devotee-name" label="Devotee name" error={errors.devoteeName?.message}>
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            autoComplete="name"
            className={inputClassName(Boolean(errors.devoteeName))}
            {...register('devoteeName')}
          />
        )}
      </FormField>
      <FormField
        id="phone"
        label="Phone number"
        hint="10 digit mobile number, +91 is optional"
        error={errors.phone?.message}
      >
        {(controlProps) => (
          <input
            {...controlProps}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={inputClassName(Boolean(errors.phone))}
            {...register('phone')}
          />
        )}
      </FormField>
      <FormField id="nakshatra" label="Birth star (nakshatra)" error={errors.nakshatra?.message}>
        {(controlProps) => (
          <select {...controlProps} className={inputClassName(Boolean(errors.nakshatra))} {...register('nakshatra')}>
            <option value="">Choose a birth star</option>
            {NAKSHATRAS.map((nakshatra) => (
              <option key={nakshatra} value={nakshatra}>
                {nakshatra}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField id="offering-date" label="Date of offering" error={errors.offeringDate?.message}>
        {(controlProps) => (
          <input
            {...controlProps}
            type="date"
            min={todayIsoDate()}
            max={latestOfferingIsoDate()}
            className={inputClassName(Boolean(errors.offeringDate))}
            {...register('offeringDate')}
          />
        )}
      </FormField>
      {submitError && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-red-900">
          <p className="font-semibold">Your order was not placed</p>
          <p className="mt-1 text-sm">{submitError}</p>
          <p className="mt-1 text-sm">Your cart and details are kept. Place the order again to retry.</p>
        </div>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded bg-orange-800 px-4 py-3 font-semibold text-white hover:bg-orange-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {isSubmitting ? 'Placing order...' : 'Place order'}
      </button>
    </form>
  )
}
