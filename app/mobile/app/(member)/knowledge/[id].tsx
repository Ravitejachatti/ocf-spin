import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Linking, StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { memberApi, Article, Product } from '../../../src/api/member';
import { domainApi } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../src/theme/tokens';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';

export default function ArticleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [feedbackSummary, setFeedbackSummary] = useState<{ averageRating: number | null; totalCount: number; helpfulCount: number } | null>(null);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [ownsSourceCase, setOwnsSourceCase] = useState(false);

  useEffect(() => {
    void Promise.all([memberApi.article(id), memberApi.feedback(id)])
      .then(([item, feedback]) => {
        setArticle(item);
        setHelpful(feedback.myFeedback?.helpful ?? null);
        setFeedbackSummary({ averageRating: feedback.averageRating, totalCount: feedback.totalCount, helpfulCount: feedback.helpfulCount });
        setRating(feedback.myFeedback?.rating ?? 0);
        setComment(feedback.myFeedback?.comment ?? '');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load article.'));
    void memberApi.bookmarks().then((items) => setBookmarked(items.some((item) => item.id === id))).catch(() => undefined);
    void memberApi.recommendedProducts(id).then(setRecommended).catch(() => undefined);
    void memberApi.article(id)
      .then((item) => domainApi.case(item.sourceCaseId).then(() => setOwnsSourceCase(true)).catch(() => setOwnsSourceCase(false)))
      .catch(() => setOwnsSourceCase(false));
  }, [id]);

  const toggleBookmark = async () => {
    try {
      const result = await memberApi.bookmark(id);
      setBookmarked(result.bookmarked);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not update bookmark.');
    }
  };

  const submitFeedback = async () => {
    if (helpful === null || rating === 0) return;
    try {
      await memberApi.submitFeedback(id, helpful, rating, comment.trim() || undefined);
      const updated = await memberApi.feedback(id);
      setFeedbackSummary({ averageRating: updated.averageRating, totalCount: updated.totalCount, helpfulCount: updated.helpfulCount });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not submit feedback.');
    }
  };

  if (!article) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{article.title}</Text>
      <Text>{article.crop?.name ?? article.cropName}</Text>
      {article.symptoms ? <Text style={styles.section}>{article.symptoms}</Text> : null}
      <Text style={styles.section}>{article.expertSolution}</Text>
      {article.evidenceMediaUrls.map((url) => /\.(jpg|jpeg|png|webp)/i.test(url)
        ? <Image key={url} source={{ uri: url }} style={styles.image} />
        : <AppButton key={url} mode="outlined" onPress={() => void Linking.openURL(url)}>{t('Open video / file', 'వీడియో / ఫైల్ తెరవండి')}</AppButton>)}
      <AppButton mode="outlined" onPress={() => void toggleBookmark()}>{bookmarked ? t('Remove bookmark', 'బుక్‌మార్క్ తీసివేయి') : t('Bookmark', 'బుక్‌మార్క్')}</AppButton>
      <View style={styles.box}>
        <Text variant="titleMedium">{t('Feedback', 'అభిప్రాయం')}</Text>
        {feedbackSummary?.totalCount ? <Text>{feedbackSummary.averageRating?.toFixed(1) ?? '-'} / 5 · {feedbackSummary.totalCount} {t('responses', 'సమాధానాలు')} · {feedbackSummary.helpfulCount} {t('helpful', 'ఉపయోగకరం')}</Text> : null}
        <View style={styles.row}>
          <AppButton mode="text" onPress={() => setHelpful(true)}>{t('Helpful', 'ఉపయోగకరం')}</AppButton>
          <AppButton mode="text" onPress={() => setHelpful(false)}>{t('Not helpful', 'ఉపయోగకరం కాదు')}</AppButton>
        </View>
        {recommended.length > 0 ? (
          <View style={styles.box}>
            <Text variant="titleMedium">{t('Recommended products', 'సిఫార్సు చేసిన ఉత్పత్తులు')}</Text>
            {recommended.map((product) => <AppButton mode="text" key={product.id} onPress={() => router.push({ pathname: routes.productDetail, params: { id: product.id } })}>{product.name}</AppButton>)}
          </View>
        ) : null}
        <AppButton mode="outlined" onPress={() => router.push({
          pathname: routes.newCase,
          params: ownsSourceCase ? { from: article.sourceCaseId } : {},
        })}>
          {t('Advice did not work? Report a follow-up', 'సలహా పని చేయలేదా? ఫాలో-అప్ రిపోర్ట్ చేయండి')}
        </AppButton>
        <Text>{t('Rating', 'రేటింగ్')}: {rating || '-'}</Text>
        <View style={styles.row}>{[1, 2, 3, 4, 5].map((value) => <AppButton mode="text" key={value} onPress={() => setRating(value)}>{String(value)}</AppButton>)}</View>
        <TextInput label={t('Comment', 'వ్యాఖ్య')} value={comment} onChangeText={setComment} multiline style={styles.field} />
        <AppButton disabled={helpful === null || rating === 0} onPress={() => void submitFeedback()}>{t('Submit feedback', 'అభిప్రాయం సమర్పించండి')}</AppButton>
      </View>
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
  section: { marginBottom: spacing.md },
  image: { width: '100%', height: 220, borderRadius: 8, marginBottom: spacing.md },
  box: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, marginTop: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.sm },
  field: { backgroundColor: colors.surface, marginBottom: spacing.sm },
});
