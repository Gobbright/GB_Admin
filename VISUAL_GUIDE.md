# Visual Guide - Assign Work Modal

## 1. ASSIGN WORK PAGE (Before Clicking)

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│  Assign Work                                                 │
│  Bulk assign or reassign all leads to employees             │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 LEADS TABLE
┌────────────────┬──────────────┬────────────┬──────────┬──────────────┐
│ Lead           │ Company      │ Status     │ Work Sta │ Action       │
├────────────────┼──────────────┼────────────┼──────────┼──────────────┤
│ 👤 John Smith  │ Tech Corp    │ [new]      │ assigned │ [Assign]💙  │
│ 👤 Sarah Lee   │ Design Inc   │ [contacted]│ assigned │ [Assign]💙  │
│ 👤 Mike Brown  │ Sales Ltd    │ [qualified]│ assigned │ [Assign]💙  │
│ 👤 Emma Davis  │ Trade Co     │ [negotiat] │ assigned │ [Assign]💙  │
└────────────────┴──────────────┴────────────┴──────────┴──────────────┘

CLICK ANY BLUE "ASSIGN" BUTTON ↓
```

## 2. MODAL OPENS (After Clicking Assign Button)

```
              ╔═══════════════════════════════════════════╗
              ║  Assign Work                         [X]  ║
              ║  Assign lead to employee with notes       ║
              ╠═══════════════════════════════════════════╣
              ║                                           ║
              ║  LEAD DETAILS                            ║
              ║  ┌─────────────────────────────────────┐ ║
              ║  │ Lead Name       John Smith          │ ║
              ║  │ Company         Tech Corp           │ ║
              ║  │ Phone           +91-9876543210      │ ║
              ║  │ Location        Chennai / Adyar     │ ║
              ║  │ Contact Person  John                │ ║
              ║  │ Status          [new]               │ ║
              ║  └─────────────────────────────────────┘ ║
              ║                                           ║
              ║  ASSIGNMENT FORM                         ║
              ║  Assign to Employee                      ║
              ║  [Select employee...             ▼]     ║
              ║                                           ║
              ║  Notes / Instructions                    ║
              ║  ┌────────────────────────────────────┐ ║
              ║  │ Add any notes or instructions...   │ ║
              ║  │                                    │ ║
              ║  │                                    │ ║
              ║  └────────────────────────────────────┘ ║
              ║  0/500 characters                        ║
              ║                                           ║
              ╠═══════════════════════════════════════════╣
              ║  [Cancel]              [Assign & Notify]  ║
              ╚═══════════════════════════════════════════╝
```

## 3. SELECT EMPLOYEE FROM DROPDOWN

```
              ╔═══════════════════════════════════════════╗
              ║  Assign Work                         [X]  ║
              ║  Assign lead to employee with notes       ║
              ╠═══════════════════════════════════════════╣
              ║                                           ║
              ║  LEAD DETAILS (same as before)           ║
              ║                                           ║
              ║  ASSIGNMENT FORM                         ║
              ║  Assign to Employee                      ║
              ║  ┌─────────────────────────────────────┐ ║
              ║  │ Thanga Durai                        │ ║
              ║  │ Vignesh                             │ ║
              ║  │ Rajesh Kumar                        │ ║
              ║  │ Priya Sharma                        │ ║
              ║  └─────────────────────────────────────┘ ║
              ║    ↑ Click to select employee             ║
              ║                                           ║
              ║  Notes / Instructions                    ║
              ║  [Textarea - still empty]                ║
              ║  0/500 characters                        ║
              ║                                           ║
              ╠═══════════════════════════════════════════╣
              ║  [Cancel]              [Assign & Notify]  ║
              ╚═══════════════════════════════════════════╝
```

## 4. FORM FILLED WITH NOTES

```
              ╔═══════════════════════════════════════════╗
              ║  Assign Work                         [X]  ║
              ║  Assign lead to employee with notes       ║
              ╠═══════════════════════════════════════════╣
              ║                                           ║
              ║  LEAD DETAILS (same as before)           ║
              ║                                           ║
              ║  ASSIGNMENT FORM                         ║
              ║  Assign to Employee                      ║
              ║  [Thanga Durai                       ▼]  ║
              ║     ✓ Employee selected                   ║
              ║                                           ║
              ║  Notes / Instructions                    ║
              ║  ┌────────────────────────────────────┐ ║
              ║  │ Follow up on pricing details,      │ ║
              ║  │ focus on Q1 implementation timeline│ ║
              ║  │ and get budget approval            │ ║
              ║  └────────────────────────────────────┘ ║
              ║  118/500 characters ✓                    ║
              ║                                           ║
              ╠═══════════════════════════════════════════╣
              ║  [Cancel]              [Assign & Notify]  ║
              ║                           ↑ Ready to click │
              ╚═══════════════════════════════════════════╝
```

## 5. CLICKING ASSIGN & NOTIFY

```
              ╔═══════════════════════════════════════════╗
              ║  Assign Work                         [X]  ║
              ║  Assign lead to employee with notes       ║
              ╠═══════════════════════════════════════════╣
              ║                                           ║
              ║  [Same form content...]                  ║
              ║                                           ║
              ╠═══════════════════════════════════════════╣
              ║  [Cancel]              [Assigning...]     ║
              ║                           ↑ Button disabled│
              ║                           Loading state    │
              ╚═══════════════════════════════════════════╝
```

## 6. SUCCESS - MODAL CLOSES

```
┌────────────────────────────────────────────────┐
│ ✅ Lead assigned successfully                  │  ← Success toast appears
└────────────────────────────────────────────────┘

Back to table:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
│  Assign Work                                                 │
│  Bulk assign or reassign all leads to employees             │
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 LEADS TABLE (Updated)
┌────────────────┬──────────────┬────────────┬──────────┬──────────────┐
│ Lead           │ Company      │ Status     │ Work Sta │ Action       │
├────────────────┼──────────────┼────────────┼──────────┼──────────────┤
│ 👤 John Smith  │ Tech Corp    │ [new]      │ assigned │ [Assign]💙  │
│                │              │            │          │ (now assigned)
│ 👤 Sarah Lee   │ Design Inc   │ [contacted]│ assigned │ [Assign]💙  │
│ 👤 Mike Brown  │ Sales Ltd    │ [qualified]│ assigned │ [Assign]💙  │
│ 👤 Emma Davis  │ Trade Co     │ [negotiat] │ assigned │ [Assign]💙  │
└────────────────┴──────────────┴────────────┴──────────┴──────────────┘
```

## 7. EMPLOYEE RECEIVES NOTIFICATION

```
╔══════════════════════════════════════════════════╗
│  Employee Dashboard - Notifications              │
╠══════════════════════════════════════════════════╣
│                                                  │
│  🎯 New Work Assigned!                          │
│  ───────────────────────────────────────────    │
│  John Smith assigned to you                      │
│  Follow up on pricing details, focus on Q1...   │
│                                                  │
│  📍 Company: Tech Corp                          │
│  📞 Phone: +91-9876543210                       │
│  🏙️  Location: Chennai / Adyar                  │
│                                                  │
│  Assigned by: Manager Name                      │
│  Date: Today at 3:45 PM                         │
│                                                  │
│  [View Details]         [Acknowledge]           │
│                                                  │
╚══════════════════════════════════════════════════╝
```

## 8. EMPLOYEE'S WORK SECTION

```
EMPLOYEE DASHBOARD → MY WORK → TODAY WORK

Manager Assigned
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌──────────────────────────────────────────────────────────────┐
│ Lead: John Smith                                              │
│ Phone: +91-9876543210                                         │
│ Company: Tech Corp                                            │
│ Location: Chennai / Adyar                                     │
│                                                               │
│ 👤 Assigned by: Manager Name                                 │
│                                                               │
│ 📝 Notes:                                                     │
│ Follow up on pricing details, focus on Q1 implementation      │
│ timeline and get budget approval                             │
│                                                               │
│ [View Details]    [Update Status]                            │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Lead: Sarah Lee                                               │
│ [More leads...]                                              │
└──────────────────────────────────────────────────────────────┘
```

## Color Guide

```
Button States:
─────────────
🔵 Default:  bg-blue-600 (Blue)
🔵 Hover:    bg-blue-700 (Darker Blue)
⚪ Cancel:   White with gray border
⚪ Disabled:  Grayed out (opacity-50)

Status Badges:
──────────────
🔵 [new]           = Blue
🟣 [contacted]     = Purple
🟠 [qualified]     = Amber
🟠 [negotiation]   = Orange
🟢 [closed/won]    = Green
🔴 [lost]          = Red

Modal Styling:
──────────────
Header:   Gradient from light blue to blue
Content:  White background
Sidebar:  Gray background
Footer:   Gray background
Overlay:  Dark semi-transparent (40% opacity)
```

## Interactive Elements

```
Clickable Items:
────────────────
[Assign] Button        → Opens modal
[X] Close button       → Closes modal
Dropdown               → Shows employee list
Textarea               → Type notes (500 char limit)
[Cancel] Button        → Closes modal, clears form
[Assign & Notify]      → Submits assignment

Hover Effects:
───────────────
Button: Changes to darker shade
Dropdown: Border focus highlight
Textarea: Border focus highlight
Table rows: Light gray background on hover

Loading States:
────────────────
Button text: "Assign & Notify" → "Assigning..."
Button disabled: true (cannot click)
Visual feedback: Opacity reduced
Cursor: Not-allowed pointer
```

---

**This is exactly what you will see on your screen when testing the implementation!**

All visual elements, colors, spacing, and interactions are complete and ready.
