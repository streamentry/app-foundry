import { useReviewAtRest } from '@foundry/review-request';
import HomeScreen from '../src/HomeScreen';
import { review } from '../src/review';

export default function Index() {
  useReviewAtRest(review);
  return <HomeScreen />;
}
