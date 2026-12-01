import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { weightStyles } from '@/components/weight-ui';
import { colors } from '@/constants/theme';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { parseWeightCsv } from '@/utils/weight-csv';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ImportWeightsButton() {
  const history = useWeightHistory();
  const pending = useRef(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function importCsv() {
    if (pending.current || !history.ready) return;
    pending.current = true;
    setImporting(true);
    setMessage('');
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        // CSV MIME types vary between file providers; validate the contents instead.
        type: '*/*',
        multiple: false,
        copyToCacheDirectory: true,
        base64: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if ((asset.size ?? 0) > MAX_FILE_SIZE) throw new Error('Choose a CSV file smaller than 5 MB.');
      // On web the picker returns a browser File; native uses the cached file URI.
      const csv = asset.file ? await asset.file.text() : await new File(asset.uri).text();
      if (csv.length > MAX_FILE_SIZE) throw new Error('Choose a CSV file smaller than 5 MB.');
      const entries = parseWeightCsv(csv);
      if (!history.importEntries(entries)) {
        setError('Could not save the import. Your history is unchanged. Please try again.');
        return;
      }
      setMessage(`Imported ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}. History and chart updated.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not import this file. Please try again.');
    } finally {
      pending.current = false;
      setImporting(false);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !history.ready || importing }}
        disabled={!history.ready || importing}
        onPress={importCsv}
        style={[weightStyles.linkTarget, { alignSelf: 'flex-start' }]}
      >
        <Text style={weightStyles.link}>{importing ? 'Importing…' : 'Import CSV'}</Text>
      </Pressable>
      <Text style={weightStyles.muted}>
        Use Date (YYYY-MM-DD) and Weight (kg) columns. Matching dates are updated.
      </Text>
      {error ? <Text selectable accessibilityRole="alert" style={{ color: colors.error, fontSize: 13, lineHeight: 20 }}>{error} No entries were imported.</Text> : null}
      {message ? <Text selectable accessibilityLiveRegion="polite" style={{ color: colors.accent, fontSize: 13, lineHeight: 20 }}>{message}</Text> : null}
    </View>
  );
}
