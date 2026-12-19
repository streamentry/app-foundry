import { useReviewAtRest } from '@foundry/review-request';
import HomeScreen from '../src/HomeScreen';
import { review } from '../src/review';
import { useStore } from '../src/store';

export default function Index() {
  const { saveError } = useStore();
  // Never ask while the "Not saved" banner is showing.
  useReviewAtRest(review, () => !saveError);
  return <HomeScreen />;
}
