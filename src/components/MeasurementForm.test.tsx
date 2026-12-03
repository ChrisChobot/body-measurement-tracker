import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MeasurementForm } from './MeasurementForm';

describe('MeasurementForm', () => {
  it('submits the date and numeric values, including decimal commas', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<MeasurementForm saving={false} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText('Measurement date'), {
      target: { value: '2024-08-19' },
    });
    fireEvent.change(screen.getByLabelText('Weight in kilograms'), {
      target: { value: '94' },
    });
    fireEvent.change(screen.getByLabelText('Upper thigh in centimetres'), {
      target: { value: '63,5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save measurement' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith({
      date: '2024-08-19',
      weight: 94,
      upperThigh: 63.5,
    }));
  });

  it('shows a validation message when no measurement is entered', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<MeasurementForm saving={false} onSave={onSave} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save measurement' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter at least one measurement');
    expect(onSave).not.toHaveBeenCalled();
  });
});
