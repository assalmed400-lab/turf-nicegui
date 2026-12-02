import os
from nicegui import ui
import pandas as pd
from datetime import datetime

# --- 1. محرك التحليل الرياضي الدقيق ---
def analyze_race_data(df: pd.DataFrame):
    results = []
    for _, row in df.iterrows():
        score = 0.0
        
        # معيار 1: حالة التنعيل (أفضلية للخيول غير المنعلة كلياً أو جزئياً)
        shoeing = str(row.get('Ferrure', '')).upper()
        if shoeing == 'D4':
            score += 35.0
        elif shoeing in ['DA', 'DP']:
            score += 20.0
            
        # معيار 2: قيمة السباق ومستوى المنافسة (Allocation)
        allocation = float(row.get('Allocation', 0))
        if allocation >= 40000:
            score += 25.0
        elif allocation >= 25000:
            score += 15.0
            
        # معيار 3: كفاءة وتوافق الفارس والمدرب (نسبة النجاح %)
        driver_rate = float(row.get('Reussite_Driver', 0))
        trainer_rate = float(row.get('Reussite_Entraineur', 0))
        harmony_bonus = 15.0 if (driver_rate > 15 and trainer_rate > 15) else 0.0
        score += (driver_rate * 0.8) + (trainer_rate * 0.7) + harmony_bonus
        
        # معيار 4: توازن النسبة (Cote)
        cote = float(row.get('Cote', 99))
        if 3.0 <= cote <= 12.0:
            score += 20.0
        elif cote < 3.0:
            score += 10.0
            
        results.append({
            'رقم': int(row['Numero']),
            'الحصان': row['Cheval'],
            'التنعيل': shoeing,
            'الفارس': row['Driver'],
            'النسبة': cote,
            'النقاط': round(score, 1)
        })
        
    res_df = pd.DataFrame(results).sort_values(by='النقاط', ascending=False)
    
    top_2 = res_df.head(2)
    num1 = top_2.iloc[0]['رقم']
    num2 = top_2.iloc[1]['رقم']
    
    score_1 = top_2.iloc[0]['النقاط']
    score_3 = res_df.iloc[2]['النقاط'] if len(res_df) > 2 else 0
    gap = score_1 - score_3
    
    if gap >= 18.0 and score_1 >= 75.0:
        decision = "راهن (BET) ✅"
        decision_color = "text-green-600 bg-green-100"
    else:
        decision = "لا تراهن (DO NOT BET) 🛑"
        decision_color = "text-red-600 bg-red-100"
        
    return res_df, (num1, num2), decision, decision_color, round(gap, 1)

# --- 2. بيانات تجريبية فورية للاختبار ---
SAMPLE_DATA = pd.DataFrame([
    {'Numero': 9, 'Cheval': 'OLDHAM', 'Ferrure': 'D4', 'Driver': 'J.M. Bazire', 'Reussite_Driver': 24, 'Reussite_Entraineur': 22, 'Allocation': 45000, 'Cote': 4.2},
    {'Numero': 4, 'Cheval': 'OH FAMILY', 'Ferrure': 'DA', 'Driver': 'E. Raffin', 'Reussite_Driver': 21, 'Reussite_Entraineur': 18, 'Allocation': 45000, 'Cote': 6.5},
    {'Numero': 8, 'Cheval': 'OASIS DU CHOQUEL', 'Ferrure': 'F', 'Driver': 'M. Abrivard', 'Reussite_Driver': 16, 'Reussite_Entraineur': 14, 'Allocation': 45000, 'Cote': 14.0},
    {'Numero': 7, 'Cheval': 'ORFEE ROSA', 'Ferrure': 'DP', 'Driver': 'F. Nivard', 'Reussite_Driver': 15, 'Reussite_Entraineur': 12, 'Allocation': 45000, 'Cote': 11.0},
])

# --- 3. بناء واجهة المستخدم السريعة (NiceGUI) ---
@ui.page('/')
def main_page():
    ui.query('body').style('background-color: #f4f6f9; font-family: sans-serif;')
    
    with ui.header().classes('bg-slate-900 text-white shadow-md p-4 justify-between items-center'):
        ui.label('🏇 المحلل الذكي للسباقات - النسخة السريعة (NiceGUI)').classes('text-xl font-bold')
        ui.label(f"تاريخ اليوم: {datetime.now().strftime('%Y-%m-%d')}").classes('text-sm text-slate-300')

    with ui.column().classes('w-full max-w-4xl mx-auto p-4 gap-6'):
        
        with ui.card().classes('w-full p-6 shadow-lg border-t-4 border-blue-600 items-center text-center'):
            ui.label('خلاصة التحليل للسباق الحالي').classes('text-gray-500 text-sm font-semibold')
            numbers_label = ui.label('-- - --').classes('text-5xl font-black text-slate-800 my-2')
            decision_badge = ui.label('في انتظار التحليل...').classes('text-xl font-bold px-6 py-2 rounded-full bg-gray-100 text-gray-600')
            gap_label = ui.label('').classes('text-xs text-gray-500 mt-2')

        with ui.row().classes('w-full justify-center gap-4'):
            def run_analysis(df_to_use):
                res_df, top_nums, decision, color_class, gap = analyze_race_data(df_to_use)
                numbers_label.set_text(f"{top_nums[0]} - {top_nums[1]}")
                decision_badge.set_text(decision)
                decision_badge.classes(replace=f'text-xl font-bold px-6 py-2 rounded-full {color_class}')
                gap_label.set_text(f"فارق القوة عن المركز الثالث: +{gap} نقطة")
                
                table.rows = res_df.to_dict('records')
                table.update()
                ui.notify('تم تحديث التحليل بدقة عالية!', type='positive')

            ui.button('⚡ تشغيل التحليل التجريبي الفوري', on_click=lambda: run_analysis(SAMPLE_DATA)).classes('bg-blue-600 text-white px-6 py-2 rounded-lg shadow')

        with ui.card().classes('w-full p-4 shadow'):
            ui.label('ترتيب الخيول حسب المعادلة المتعددة').classes('text-lg font-bold mb-2 text-slate-700')
            columns = [
                {'name': 'رقم', 'label': 'الرقم', 'field': 'رقم', 'align': 'center', 'sortable': True},
                {'name': 'الحصان', 'label': 'اسم الحصان', 'field': 'الحصان', 'align': 'left'},
                {'name': 'التنعيل', 'label': 'التنعيل', 'field': 'التنعيل', 'align': 'center'},
                {'name': 'الفارس', 'label': 'الفارس', 'field': 'الفارس', 'align': 'left'},
                {'name': 'النسبة', 'label': 'النسبة (Cote)', 'field': 'النسبة', 'align': 'center'},
                {'name': 'النقاط', 'label': 'مجموع النقاط', 'field': 'النقاط', 'align': 'center', 'sortable': True},
            ]
            table = ui.table(columns=columns, rows=[], row_key='رقم').classes('w-full')

port = int(os.environ.get('PORT', 8080))
ui.run(host='0.0.0.0', port=port, title='Turf Pro Analyzer', reload=False)
