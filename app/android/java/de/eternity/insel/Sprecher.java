package de.eternity.insel;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Deutsche Stimmen des Geräts. Stimmen, die den Text ins Netz schicken würden, bleiben außen vor. */
final class Sprecher {
    interface Melder { void melde(String art, int id); }

    private final Melder melder;
    private final TextToSpeech tts;
    private volatile boolean bereit;
    private volatile List<Voice> stimmen = Collections.emptyList();
    private volatile boolean ohneNamen;      // Manche Sprachausgaben können Deutsch, zählen ihre Stimmen aber nicht auf

    Sprecher(Context c, Melder m) {
        melder = m;
        tts = new TextToSpeech(c.getApplicationContext(), this::gestartet);
    }

    private void gestartet(int wie) {
        if (wie != TextToSpeech.SUCCESS) return;
        // Auf einem eigenen Faden, denn die Abfrage der Stimmen wartet auf ein anderes Programm
        new Thread(() -> {
            try {
                tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { sage("start", id); }
                    @Override public void onDone(String id) { sage("ende", id); }
                    @Override public void onError(String id) { sage("fehler", id); }
                    @Override public void onError(String id, int grund) { sage("fehler", id); }
                    @Override public void onStop(String id, boolean mitten) { sage("fehler", id); }
                });
                int kann = tts.setLanguage(Locale.GERMANY);
                List<Voice> gut = new ArrayList<>();
                Set<Voice> alle = tts.getVoices();
                if (alle != null) for (Voice v : alle) {
                    Set<String> f = v.getFeatures();
                    if (v.getLocale() != null && "de".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired()
                            && (f == null || !f.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) gut.add(v);
                }
                Collections.sort(gut, (a, b) -> a.getQuality() != b.getQuality() ? b.getQuality() - a.getQuality() : a.getName().compareTo(b.getName()));
                stimmen = gut;
                ohneNamen = gut.isEmpty() && alle == null && kann >= TextToSpeech.LANG_AVAILABLE;
                bereit = true;
                melder.melde("stimmen", 0);
            } catch (RuntimeException e) { bereit = false; }
        }, "stimmen").start();
    }

    private void sage(String art, String id) {
        try { melder.melde(art, Integer.parseInt(id)); } catch (NumberFormatException e) { /* nicht von uns */ }
    }

    String liste() {
        JSONArray a = new JSONArray();
        try {
            if (bereit) {
                for (Voice v : stimmen) a.put(new JSONObject().put("name", v.getName()).put("lang", v.getLocale().toLanguageTag()));
                if (ohneNamen) a.put(new JSONObject().put("name", "").put("lang", "de-DE"));
            }
        } catch (org.json.JSONException e) { /* dann eben ohne Stimmen */ }
        return a.toString();
    }

    void sprich(int id, String text, String stimme, float hoehe, float tempo, float laut) {
        if (!bereit) { melder.melde("fehler", id); return; }
        for (Voice v : stimmen) if (v.getName().equals(stimme)) { tts.setVoice(v); break; }
        tts.setPitch(hoehe);
        tts.setSpeechRate(tempo);
        Bundle b = new Bundle();
        b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, laut);
        if (tts.speak(text, TextToSpeech.QUEUE_ADD, b, String.valueOf(id)) != TextToSpeech.SUCCESS) melder.melde("fehler", id);
    }

    void stille() { if (bereit) tts.stop(); }

    void ende() { bereit = false; tts.stop(); tts.shutdown(); }
}
