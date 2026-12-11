from decimal import Decimal, InvalidOperation

THEME_MODES = ('light', 'dark', 'system')
DEFAULTS = {'concurrency_mode': 'auto', 'concurrent_downloads': 3,
            'speed_limit_mbps': '0', 'auto_compress': False, 'transfer_mode':'stable',
            'notification_mode':'always'}


def normalize_settings(data, strict=True):
    if not isinstance(data, dict):
        raise ValueError('Ayarlar bir nesne olmalı.')
    if not strict:
        # A single damaged field must not discard unrelated saved preferences.
        recovered=dict(data)
        groups=[('concurrency_mode',),('transfer_mode',),('notification_mode',),
                ('concurrent_downloads',),('auto_compress',),('speed_limit_mbps','speed_limit'),('theme',)]
        for group in groups:
            selection={key:data[key] for key in group if key in data}
            try:normalize_settings(selection)
            except (ValueError,TypeError):
                for key in group:recovered.pop(key,None)
        return normalize_settings(recovered)
    result = dict(DEFAULTS, **data)
    if 'theme' in result and result['theme'] not in THEME_MODES:
        raise ValueError('Invalid theme preference.')
    if result['concurrency_mode'] not in ('auto', 'manual'):
        raise ValueError('İndirme yönetimi otomatik veya manuel olmalı.')
    if result['transfer_mode'] not in ('stable','auto'):
        raise ValueError('Invalid transfer mode.')
    if result['notification_mode'] not in ('always','background','never'):
        if strict:raise ValueError('Invalid notification mode.')
        result['notification_mode']=DEFAULTS['notification_mode']
    value = result['concurrent_downloads']
    if isinstance(value, bool) or str(value) not in [str(n) for n in range(1, 11)]:
        raise ValueError('Manuel indirme sayısı 1–10 arasında olmalı.')
    result['concurrent_downloads'] = int(value)
    try:
        if 'speed_limit_mbps' not in data and data.get('speed_limit'):
            rate = Decimal(str(data['speed_limit'])) / 1000  # legacy Kbps
        else:
            rate = Decimal(str(result['speed_limit_mbps'] or '0'))
        if not rate.is_finite() or rate < 0 or rate > 100000:
            raise ValueError('Toplam hız sınırı 0–100000 Mbps arasında olmalı.')
        if 0 < rate < Decimal('0.001'):
            raise ValueError('Pozitif hız sınırı en az 0,001 Mbps olmalı.')
    except (InvalidOperation, TypeError):
        raise ValueError('Geçersiz toplam hız sınırı.')
    result['speed_limit_mbps'] = format(rate, 'f')
    if not isinstance(result['auto_compress'], bool):
        raise ValueError('Geçersiz sıkıştırma ayarı.')
    result.pop('speed_limit', None)
    return result


def bytes_per_second(settings):
    return int(Decimal(settings['speed_limit_mbps']) * 125000)
